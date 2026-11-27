import "./load-test-env";
import { describe, expect, it, vi } from "vitest";

// Cheap hashing keeps the many changes below fast; the checks compare real bcrypt hashes either way.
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
const pw = (n: number) => "Rotation-Phrase-" + String(n);

async function member(password: string) {
  const ws = await makeWorkspace("pw-history");
  const role = await makeRole(ws.id, [["companies", "READ"]]);
  const user = await makeUser({ password });
  await makeMembership(user.id, ws.id, role.id);
  return { user, ctx: personCtx(user.id, ws.id, role.id) };
}

describe("password history", () => {
  it("keeps the last five hashes and refuses any of them on change", async () => {
    const { user, ctx } = await member(pw(0));
    let current = pw(0);
    for (let n = 1; n <= 6; n += 1) {
      await changePassword(ctx, { currentPassword: current, newPassword: pw(n) });
      current = pw(n);
    }
    const kept = await db.userPasswordHistory.findMany({ where: { userId: user.id } });
    expect(kept).toHaveLength(5);
    expect(JSON.stringify(kept)).not.toContain("Rotation-Phrase");
    await expect(changePassword(ctx, { currentPassword: current, newPassword: pw(2) })).rejects.toMatchObject({
      message: REUSED,
      fieldErrors: { newPassword: [REUSED] },
    });
    // pw(1) has aged out of the last five, and so has the first password (kept as the outgoing hash on the first change).
    await changePassword(ctx, { currentPassword: current, newPassword: pw(1) });
    expect(await db.userPasswordHistory.count({ where: { userId: user.id } })).toBe(5);
    await changePassword(ctx, { currentPassword: pw(1), newPassword: pw(0) });
  }, TIMEOUT);

  it("refuses a reset to a recent password and leaves the link usable", async () => {
    const { user, ctx } = await member(pw(0));
    await changePassword(ctx, { currentPassword: pw(0), newPassword: pw(10) });
    const token = "reuse-" + uniqueSuffix() + "-".padEnd(30, "x");
    await db.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashResetToken(token), expiresAt: new Date(Date.now() + 3_600_000) },
    });
    await expect(resetPassword({ token, password: pw(10) })).rejects.toBeInstanceOf(ValidationError);
    await expect(resetPassword({ token, password: pw(10) })).rejects.toMatchObject({ message: REUSED });
    const row = await db.passwordResetToken.findUniqueOrThrow({ where: { tokenHash: hashResetToken(token) } });
    expect(row.usedAt).toBeNull();
    await resetPassword({ token, password: pw(11) });
    // The opening password (kept as the outgoing hash), pw(10) and pw(11).
    expect(await db.userPasswordHistory.count({ where: { userId: user.id } })).toBe(3);
  }, TIMEOUT);
});
