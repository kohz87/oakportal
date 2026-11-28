import type { ScopedTx } from "@/lib/db/scoped-types";

// Which of these recipients already have a trail: audit events, email deliveries or filled field values.
// Such a recipient must never be hard-deleted, because the trail would go with it (or block the delete).
export async function findRecipientsWithHistory(tx: ScopedTx, recipientIds: string[]): Promise<Set<string>> {
  if (recipientIds.length === 0) return new Set();
  const [events, deliveries, values] = await Promise.all([
    tx.esigningEnvelopeEvent.findMany({ where: { recipientId: { in: recipientIds } }, select: { recipientId: true }, distinct: ["recipientId"] }),
    tx.esigningEmailDelivery.findMany({ where: { recipientId: { in: recipientIds } }, select: { recipientId: true }, distinct: ["recipientId"] }),
    tx.esigningDocumentFieldValue.findMany({ where: { recipientId: { in: recipientIds } }, select: { recipientId: true }, distinct: ["recipientId"] }),
  ]);
  const found = new Set<string>();
  for (const row of [...events, ...deliveries]) if (row.recipientId) found.add(row.recipientId);
  for (const row of values) found.add(row.recipientId);
  return found;
}
