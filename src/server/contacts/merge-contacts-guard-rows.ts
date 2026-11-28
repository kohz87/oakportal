import type { Contact } from "@/generated/prisma/client";
import { ConflictError } from "@/lib/errors";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Touches each contact row with a conditional update that only matches the row version that was read. A change made after
// the read gives a count of 0 and the merge refuses; a change in progress waits on the row lock until this merge ends.
export async function guardContactRows(tx: ScopedTx, contacts: readonly Contact[]): Promise<void> {
  for (const contact of contacts) {
    const done = await tx.contact.updateMany({
      where: { id: contact.id, deletedAt: null, updatedAt: contact.updatedAt },
      data: { updatedAt: new Date() },
    });
    if (done.count !== 1) throw new ConflictError("A contact changed while it was being merged. Try the merge again.");
  }
}
