import "./load-test-env";
import { describe, expect, it } from "vitest";
import { hashResetToken } from "@/lib/auth/hash-reset-token";
import { db } from "@/lib/db/client";
import { peekResetEmail } from "@/server/auth/peek-reset-email";
import { makeUser } from "./helpers/make-user";
import { uniqueSuffix } from "./helpers/unique-suffix";

async function addToken(userId: string, options: { usedAt?: Date; expiresAt?: Date } = {}) {
  const token = "peek-" + uniqueSuffix() + "-token";
  await db.passwordResetToken.create({
    data: {
      userId,
      tokenHash: hashResetToken(token),
      expiresAt: options.expiresAt ?? new Date(Date.now() + 30 * 60_000),
      usedAt: options.usedAt ?? null,
    },
  });
  return token;
}

describe("peekResetEmail", () => {
  it("returns the email for a live link", async () => {
    const user = await makeUser({ password: "Old-Passphrase-42" });
    expect(await peekResetEmail(await addToken(user.id))).toBe(user.email);
  });

  it("returns null for an unknown, used or expired link", async () => {
    const user = await makeUser({ password: "Old-Passphrase-42" });
    expect(await peekResetEmail("nope")).toBeNull();
    expect(await peekResetEmail("")).toBeNull();
    expect(await peekResetEmail(await addToken(user.id, { usedAt: new Date() }))).toBeNull();
    expect(await peekResetEmail(await addToken(user.id, { expiresAt: new Date(Date.now() - 1000) }))).toBeNull();
  });
});
