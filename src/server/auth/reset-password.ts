import { writeAudit } from "@/lib/audit/write-audit";
import { hashPassword } from "@/lib/auth/hash-password";
import { hashResetToken } from "@/lib/auth/hash-reset-token";
import { revokeUserSessions } from "@/lib/auth/revoke-user-sessions";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { firstActiveCtx } from "@/lib/workspace/first-active-ctx";
import { parseInput } from "./parse-input";
import { resetPasswordSchema } from "./schemas";

const INVALID_LINK = "This reset link is invalid or has expired.";

// Throws ValidationError for a bad password or a token that is unknown, used, or expired.
export async function resetPassword(input: unknown): Promise<void> {
  const { token, password } = parseInput(resetPasswordSchema, input);
  const passwordHash = await hashPassword(password);
  const now = new Date();
  const invalid = () => new ValidationError(INVALID_LINK, { token: ["Request a new reset link."] });

  const row = await db.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
    select: { id: true, userId: true, usedAt: true, expiresAt: true },
  });
  if (!row || row.usedAt !== null || row.expiresAt <= now) throw invalid();
  const ctx = await firstActiveCtx(row.userId);

  await db.$transaction(async (tx) => {
    // Claim the token atomically: only one request can move usedAt from null.
    const claim = await tx.passwordResetToken.updateMany({
      where: { id: row.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claim.count !== 1) throw invalid();
    await tx.user.update({
      where: { id: row.userId },
      data: { passwordHash, mustChangePassword: false },
    });
    await revokeUserSessions(row.userId, tx);
    if (ctx) {
      await writeAudit(tx, ctx, {
        action: "PASSWORD_RESET",
        resource: "users",
        resourceId: row.userId,
        summary: "Password reset from email link",
      });
    }
  });
}
