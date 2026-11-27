import type { Prisma } from "@/generated/prisma/client";
import { PASSWORD_HISTORY_LIMIT } from "./password-history-limit";

// Keeps the hash of a password that was just set, and drops all but the newest five for this person.
// Hashes only: the password itself is never stored.
export async function recordPasswordHistory(tx: Prisma.TransactionClient, userId: string, hash: string): Promise<void> {
  await tx.userPasswordHistory.create({ data: { userId, hash } });
  const stale = await tx.userPasswordHistory.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: PASSWORD_HISTORY_LIMIT,
    select: { id: true },
  });
  if (stale.length > 0) await tx.userPasswordHistory.deleteMany({ where: { id: { in: stale.map((row) => row.id) } } });
}
