import { verifyPassword } from "@/lib/auth/verify-password";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { PASSWORD_HISTORY_LIMIT, PASSWORD_REUSED_MESSAGE } from "./password-history-limit";

// Refuses a password that matches the current one or any of the last five hashes kept for this person.
// The field name is where the form shows the message (newPassword when changing, password when resetting).
export async function assertPasswordNotReused(userId: string, password: string, field: string): Promise<void> {
  const [user, history] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } }),
    db.userPasswordHistory.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: PASSWORD_HISTORY_LIMIT,
      select: { hash: true },
    }),
  ]);
  const hashes = new Set(history.map((row) => row.hash));
  if (user?.passwordHash) hashes.add(user.passwordHash);
  const matches = await Promise.all([...hashes].map((hash) => verifyPassword(password, hash)));
  if (matches.some(Boolean)) throw new ValidationError(PASSWORD_REUSED_MESSAGE, { [field]: [PASSWORD_REUSED_MESSAGE] });
}
