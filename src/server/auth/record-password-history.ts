import type { Prisma } from "@/generated/prisma/client";
import { PASSWORD_HISTORY_LIMIT } from "./password-history-limit";

// Keeps the hash of a password that was just set, and drops all but the newest five for this person.
// outgoingHash is the hash being replaced: a password set before history existed is kept too, so P0 to P1 and back to P0 is
// refused. It is skipped when history already holds that exact hash. Hashes only: the password itself is never stored.
export async function recordPasswordHistory(
  tx: Prisma.TransactionClient,
  userId: string,
  hash: string,
  outgoingHash?: string | null,
): Promise<void> {
  if (outgoingHash && outgoingHash !== hash) {
    const known = await tx.userPasswordHistory.findFirst({ where: { userId, hash: outgoingHash }, select: { id: true } });
    // One millisecond earlier, so the outgoing hash always ranks older than the new one.
    if (!known) await tx.userPasswordHistory.create({ data: { userId, hash: outgoingHash, createdAt: new Date(Date.now() - 1) } });
  }
  await tx.userPasswordHistory.create({ data: { userId, hash } });
  const stale = await tx.userPasswordHistory.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: PASSWORD_HISTORY_LIMIT,
    select: { id: true },
  });
  if (stale.length > 0) await tx.userPasswordHistory.deleteMany({ where: { id: { in: stale.map((row) => row.id) } } });
}
