import type { ScopedTx } from "@/lib/db/scoped-types";
import { hasCurrentGenerationKeys } from "./has-current-generation-keys";

// The "feeLineId|billingPeriodKey" of the given periods that already have a live (not cancelled) row carrying the current
// generation keys. Such a period keeps a row whatever else is cancelled beside it.
export async function findPeriodsWithCurrentRow(tx: ScopedTx, periods: { feeLineId: string; billingPeriodKey: string }[]): Promise<Set<string>> {
  if (periods.length === 0) return new Set();
  const live = await tx.billingOccurrence.findMany({
    where: {
      status: { not: "CANCELLED" },
      feeLineId: { in: [...new Set(periods.map((row) => row.feeLineId))] },
      billingPeriodKey: { in: [...new Set(periods.map((row) => row.billingPeriodKey))] },
    },
    select: { feeLineId: true, billingPeriodKey: true, generationKey: true, scheduleEntryKey: true },
  });
  return new Set(live.filter(hasCurrentGenerationKeys).map((row) => row.feeLineId + "|" + row.billingPeriodKey));
}
