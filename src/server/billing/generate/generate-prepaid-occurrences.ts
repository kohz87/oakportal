import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import type { ScopedTx } from "../scoped-tx";
import { SCHEDULE_GENERATION_PREFIX, PREPAID_SCHEDULE_ENTRY_KEY } from "../billing-constants";
import { enumeratePrepaidPeriods } from "../schedule/enumerate-prepaid-periods";
import { loadPrepaidFeeLines } from "./load-prepaid-fee-lines";

// One open occurrence per fee line per prepaid period whose expected date is in the window. Existing rows
// (any status) are never duplicated: the unique key skips them, so a second run creates nothing.
export async function generatePrepaidOccurrences(tx: ScopedTx, workspaceId: string, window: { from: string; to: string }): Promise<number> {
  const lines = await loadPrepaidFeeLines(tx);
  const rows = lines.flatMap((line) => enumeratePrepaidPeriods({
    cadence: line.billingFrequency,
    startDate: line.startDayKey,
    from: window.from,
    to: window.to,
  }).map((period) => ({
    workspaceId,
    companyId: line.companyId,
    clientServiceId: line.clientServiceId,
    feeLineId: line.id,
    billingPeriodKey: period.billingPeriodKey,
    scheduleEntryKey: PREPAID_SCHEDULE_ENTRY_KEY,
    generationKey: SCHEDULE_GENERATION_PREFIX + line.id,
    calculatedExpectedDate: dayKeyToDbDate(period.expectedDate),
    operativeExpectedDate: dayKeyToDbDate(period.expectedDate),
    baseAmountCents: line.amountCents,
    baseCurrency: line.currency,
    operativeAmountCents: line.amountCents,
    operativeCurrency: line.currency,
    status: "OPEN" as const,
  })));
  if (rows.length === 0) return 0;
  const result = await tx.billingOccurrence.createMany({ data: rows, skipDuplicates: true });
  return result.count;
}
