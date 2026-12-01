import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { SCHEDULE_GENERATION_PREFIX, PREPAID_SCHEDULE_ENTRY_KEY } from "../billing-constants";
import { enumeratePrepaidPeriods } from "../schedule/enumerate-prepaid-periods";
import type { ExpectedOccurrence } from "./expected-occurrence";
import { reopenCancelledOccurrences } from "./reopen-cancelled-occurrences";
import { adoptLegacyOccurrences, type AdoptedOccurrence } from "./adopt-legacy-occurrences";
import { loadPrepaidFeeLines } from "./load-prepaid-fee-lines";

// One open occurrence per fee line per prepaid period whose expected date is in the window. Existing rows
// (any status, and any generation keys: an earlier row is adopted first, or blocks the period) are never duplicated, so a second run creates nothing. Also returns the schedule
// the lines call for, so rows that no longer match it can be cancelled and moved ones realigned.
export async function generatePrepaidOccurrences(
  tx: ScopedTx,
  workspaceId: string,
  window: { from: string; to: string },
): Promise<{ created: number; adopted: AdoptedOccurrence[]; expected: ExpectedOccurrence[] }> {
  const lines = await loadPrepaidFeeLines(tx);
  const rows = lines.flatMap((line) => enumeratePrepaidPeriods({
    cadence: line.billingFrequency,
    startDate: line.startDayKey,
    from: window.from,
    to: window.to,
    endDate: line.endDayKey,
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
  if (rows.length === 0) return { created: 0, adopted: [], expected: [] };
  const { adopted, blocked } = await adoptLegacyOccurrences(tx, rows);
  const result = await tx.billingOccurrence.createMany({
    data: rows.filter((row) => !blocked.has(row.feeLineId + "|" + row.billingPeriodKey)),
    skipDuplicates: true,
  });
  const reopened = await reopenCancelledOccurrences(tx, rows);
  return { created: result.count + reopened, adopted, expected: rows };
}
