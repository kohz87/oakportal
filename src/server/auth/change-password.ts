import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { hashPassword } from "@/lib/auth/hash-password";
import { verifyPassword } from "@/lib/auth/verify-password";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { changePasswordSchema } from "./schemas";
import { parseInput } from "./parse-input";

// For the signed-in person changing their own password. Requires the current password.
export async function changePassword(ctx: Ctx, input: unknown): Promise<void> {
  const { currentPassword, newPassword } = parseInput(changePasswordSchema, input);
  const user = await db.user.findUnique({ where: { id: ctx.userId }, select: { passwordHash: true } });
  if (!user) throw new PermissionError("Sign in to continue.");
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
  const passwordHash = await hashPassword(newPassword);
  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: ctx.userId },
      data: { passwordHash, mustChangePassword: false },
    });
    await writeAudit(tx, ctx, {
      action: "PASSWORD_CHANGED",
      resource: "users",
      resourceId: ctx.userId,
      summary: "Password changed",
    });
  });
}
