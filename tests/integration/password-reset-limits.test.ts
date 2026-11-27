import "./load-test-env";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/hash-password", async () => {
  const { hash } = await import("bcryptjs");
  return { hashPassword: vi.fn((password: string) => hash(password, 4)) };
});

import { hashResetToken } from "@/lib/auth/hash-reset-token";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { changePassword } from "@/server/auth/change-password";
import { resetPassword } from "@/server/auth/reset-password";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const REUSED = "Choose a password you have not used recently";
const TIMEOUT = 60_000;

async function member(password: string) {
  const ws = await makeWorkspace("pw-reset-limits");
  const role = await makeRole(ws.id, [["companies", "READ"]]);
  const user = await makeUser({ password });
  await makeMembership(user.id, ws.id, role.id);
  return { user, ctx: personCtx(user.id, ws.id, role.id) };
}

async function link(userId: string) {
  const token = "limit-" + uniqueSuffix() + "-".padEnd(30, "x");
  await db.passwordResetToken.create({ data: { userId, tokenHash: hashResetToken(token), expiresAt: new Date(Date.now() + 3_600_000) } });
  return token;
}

describe("reset password limits and history", () => {
  it("uses up the link after five refused passwords", async () => {
    const { user } = await member("Opening-Phrase-0");
    const token = await link(user.id);
    for (let n = 0; n < 5; n += 1) {
      await expect(resetPassword({ token, password: "Opening-Phrase-0" })).rejects.toMatchObject({ message: REUSED });
    }
    const row = await db.passwordResetToken.findUniqueOrThrow({ where: { tokenHash: hashResetToken(token) } });
    expect(row.usedAt).not.toBeNull();
    await expect(resetPassword({ token, password: "Brand-New-Phrase-9" })).rejects.toBeInstanceOf(ValidationError);
  }, TIMEOUT);

  it("limits tries per address, and ignores a missing address", async () => {
    const ip = "198.51.100." + (Math.floor(Math.random() * 200) + 1) + "-" + uniqueSuffix();
    for (let n = 0; n < 20; n += 1) {
      await expect(resetPassword({ token: "x".repeat(40), password: "Brand-New-Phrase-9" }, { ip })).rejects.toMatchObject({
        message: "This reset link is invalid or has expired.",
      });
    }
    await expect(resetPassword({ token: "x".repeat(40), password: "Brand-New-Phrase-9" }, { ip })).rejects.toMatchObject({
      message: "Too many attempts. Try again in a few minutes.",
    });
    await expect(resetPassword({ token: "x".repeat(40), password: "Brand-New-Phrase-9" })).rejects.toMatchObject({
      message: "This reset link is invalid or has expired.",
    });
  }, TIMEOUT);

  it("refuses going back to the password that predates history (P0 to P1 to P0)", async () => {
    const { user, ctx } = await member("Opening-Phrase-0");
    await changePassword(ctx, { currentPassword: "Opening-Phrase-0", newPassword: "Second-Phrase-1" });
    await expect(changePassword(ctx, { currentPassword: "Second-Phrase-1", newPassword: "Opening-Phrase-0" })).rejects.toMatchObject({ message: REUSED });
    // The same through a reset link.
    const token = await link(user.id);
    await expect(resetPassword({ token, password: "Opening-Phrase-0" })).rejects.toMatchObject({ message: REUSED });
    await resetPassword({ token, password: "Third-Phrase-2" });
    const token2 = await link(user.id);
    await expect(resetPassword({ token: token2, password: "Second-Phrase-1" })).rejects.toMatchObject({ message: REUSED });
    // Hashes of P0, P1 and P2 are all kept, each once.
    expect(await db.userPasswordHistory.count({ where: { userId: user.id } })).toBe(3);
  }, TIMEOUT);
});
