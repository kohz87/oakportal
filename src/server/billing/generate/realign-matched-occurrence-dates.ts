import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { expectedOccurrenceKey, type ExpectedOccurrence } from "./expected-occurrence";

// A scheduled row that still matches its fee line's schedule but carries a different date (the start day moved inside the
// same period) follows the schedule. Only future open rows with no date override move. Returns how many rows changed.
export async function realignMatchedOccurrenceDates(tx: ScopedTx, expected: ExpectedOccurrence[]): Promise<number> {
  if (expected.length === 0) return 0;
  const wanted = new Map(expected.map((entry) => [expectedOccurrenceKey(entry), entry.calculatedExpectedDate]));
  const rows = await tx.billingOccurrence.findMany({
    where: {
      status: "OPEN",
      dateOverridden: false,
      feeLineId: { in: [...new Set(expected.map((entry) => entry.feeLineId))] },
      operativeExpectedDate: { gte: dayKeyToDbDate(singaporeDayKey(new Date())) },
    },
    select: { id: true, feeLineId: true, generationKey: true, billingPeriodKey: true, calculatedExpectedDate: true },
  });
  let changed = 0;
  for (const row of rows) {
    const date = wanted.get(expectedOccurrenceKey(row));
    if (!date || date.getTime() === row.calculatedExpectedDate.getTime()) continue;
    await tx.billingOccurrence.update({ where: { id: row.id }, data: { calculatedExpectedDate: date, operativeExpectedDate: date } });
    changed += 1;
  }
  return changed;
}
