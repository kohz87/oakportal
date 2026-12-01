import type { ScopedTx } from "@/lib/db/scoped-types";

// The one place open rows are cancelled by the system: status, time and reason, no person. Only rows still open are
// touched, with no date or value override, so a row billed, deferred or overridden in the meantime is left alone. Used by the generator and the duplicate repair script.
// Returns how many rows were cancelled.
export async function cancelOpenOccurrences(tx: ScopedTx, ids: string[], reason: string): Promise<number> {
  if (ids.length === 0) return 0;
  const result = await tx.billingOccurrence.updateMany({
    where: { id: { in: ids }, status: "OPEN", dateOverridden: false, valueOverridden: false },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: reason },
  });
  return result.count;
}
