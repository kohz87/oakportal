import type { ScopedTx } from "@/lib/db/scoped-types";
import { SYSTEM_CANCELLATION_REASONS } from "./cancellation-reasons";
import { expectedOccurrenceKey, type ExpectedOccurrence } from "./expected-occurrence";

// A row the generator cancelled (schedule replaced, line or service ended, service paused) is set back to open when the
// schedule expects it again, so undoing a change does not lose the billing. Rows a person cancelled, and overridden rows, stay.
// The repricing and date steps that run afterwards bring its amount and date in line. Returns how many rows were reopened.
export async function reopenCancelledOccurrences(tx: ScopedTx, expected: ExpectedOccurrence[]): Promise<number> {
  if (expected.length === 0) return 0;
  const wanted = new Set(expected.map(expectedOccurrenceKey));
  const candidates = await tx.billingOccurrence.findMany({
    where: {
      status: "CANCELLED",
      cancellationReason: { in: SYSTEM_CANCELLATION_REASONS },
      cancelledById: null,
      feeLineId: { in: [...new Set(expected.map((entry) => entry.feeLineId))] },
    },
    select: { id: true, feeLineId: true, generationKey: true, billingPeriodKey: true },
  });
  const ids = candidates.filter((row) => wanted.has(expectedOccurrenceKey(row))).map((row) => row.id);
  if (ids.length === 0) return 0;
  const result = await tx.billingOccurrence.updateMany({
    where: { id: { in: ids }, status: "CANCELLED" },
    data: { status: "OPEN", cancelledAt: null, cancelledById: null, cancellationReason: null },
  });
  return result.count;
}
