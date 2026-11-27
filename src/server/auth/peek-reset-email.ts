import { hashResetToken } from "@/lib/auth/hash-reset-token";
import { db } from "@/lib/db/client";

// The email a reset link belongs to, for the "For {email}" line on the reset page. Null for an unknown, used or expired link.
export async function peekResetEmail(token: string): Promise<string | null> {
  if (token === "" || token.length > 200) return null;
  const row = await db.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
    select: { usedAt: true, expiresAt: true, userId: true },
  });
  if (!row || row.usedAt !== null || row.expiresAt <= new Date()) return null;
  const owner = await db.user.findUnique({ where: { id: row.userId }, select: { email: true, status: true } });
  return owner?.status === "ACTIVE" ? owner.email : null;
}
