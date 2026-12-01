import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { createSession } from "@/lib/auth/create-session";
import { hashPassword } from "@/lib/auth/hash-password";
import { verifyPassword } from "@/lib/auth/password/verify-password";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPasswordNotReused } from "./assert-password-not-reused";
import { recordPasswordHistory } from "./record-password-history";
import { changePasswordSchema } from "./schemas";

// For the signed-in person changing their own password. Requires the current password.
// Revokes every session of the user and returns a fresh token; the caller sets the cookie.
export async function changePassword(ctx: Ctx, input: unknown, options: { remember?: boolean } = {}): Promise<{ token: string }> {
  const userId = ctx.userId;
  if (userId === null) throw new PermissionError("Sign in to continue.");
  const { currentPassword, newPassword } = parseOrThrow(changePasswordSchema, input);
  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user) throw new PermissionError("Sign in to continue.");
  if (!user.passwordHash) throw new PermissionError("This account does not use a password.");
  const currentOk = await verifyPassword(currentPassword, user.passwordHash);
  if (!currentOk) {
    throw new ValidationError("Your current password is incorrect.", {
      currentPassword: ["Check the password and try again."],
    });
  }
  if (currentPassword === newPassword) {
    throw new ValidationError("Choose a different password.", {
      newPassword: ["Use a password that is not your current one."],
    });
  }
  await assertPasswordNotReused(userId, newPassword, "newPassword");
  const passwordHash = await hashPassword(newPassword);
  return db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword: false },
    });
    await recordPasswordHistory(tx, userId, passwordHash, user.passwordHash);
    await tx.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    const token = await createSession({ userId, workspaceId: ctx.workspaceId, ip: ctx.ip, remember: options.remember ?? false }, tx);
    await writeAudit(tx, ctx, {
      action: "PASSWORD_CHANGED",
      resource: "users",
      resourceId: userId,
      summary: "Password changed",
    });
    return { token };
  });
}
