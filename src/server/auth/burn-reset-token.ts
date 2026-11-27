import { db } from "@/lib/db/client";

// Uses up a reset link, so it can no longer be tried.
export async function burnResetToken(tokenId: string): Promise<void> {
  await db.passwordResetToken.updateMany({ where: { id: tokenId, usedAt: null }, data: { usedAt: new Date() } });
}
