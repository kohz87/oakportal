import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { POSTPAID_GENERATION_PREFIX } from "../billing-constants";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { expectedOccurrenceKey, type ExpectedOccurrence } from "./expected-occurrence";

import { SCHEDULE_REPLACED_REASON } from "./cancellation-reasons";
import { cancelOpenOccurrences } from "./cancel-open-occurrences";
import { findPeriodsWithCurrentRow } from "./find-periods-with-current-row";

export { SCHEDULE_REPLACED_REASON };

// When a fee line's schedule changes (a new cadence, start date or timing), the open rows that no longer match it are
// cancelled so the new schedule does not bill beside them. Only future rows inside the generation window with no date or
// value override, on live services and active fee lines, are considered. A postpaid row of a line that is still postpaid
// follows its filing, not the schedule, so it stays. Returns how many rows were cancelled.
export async function cancelUnmatchedOccurrences(tx: ScopedTx, expected: ExpectedOccurrence[], window: { from: string; to: string }): Promise<number> {
  const today = singaporeDayKey(new Date());
  const from = window.from > today ? window.from : today;
  if (from > window.to) return 0;
  const candidates = await tx.billingOccurrence.findMany({
    where: {
      status: "OPEN",
      dateOverridden: false,
      valueOverridden: false,
      operativeExpectedDate: { gte: dayKeyToDbDate(from), lte: dayKeyToDbDate(window.to) },
    },
    select: { id: true, clientServiceId: true, feeLineId: true, generationKey: true, billingPeriodKey: true },
  });
  if (candidates.length === 0) return 0;
  const [services, lines] = await Promise.all([
    tx.clientService.findMany({ where: { deletedAt: null, status: "ACTIVE" }, select: { id: true } }),
    tx.clientServiceFeeLine.findMany({
      where: { id: { in: [...new Set(candidates.map((row) => row.feeLineId))] } },
      select: { id: true, isActive: true, deletedAt: true, billingTiming: true, isIncluded: true },
    }),
  ]);
  const liveServices = new Set(services.map((service) => service.id));
  const lineById = new Map(lines.map((line) => [line.id, line]));
  const wanted = new Set(expected.map(expectedOccurrenceKey));
  const stale = candidates.filter((row) => {
    const line = lineById.get(row.feeLineId);
    if (!line || !line.isActive || line.deletedAt || !liveServices.has(row.clientServiceId)) return false;
    if (wanted.has(expectedOccurrenceKey(row))) return false;
    return !(row.generationKey.startsWith(POSTPAID_GENERATION_PREFIX) && line.billingTiming === "POSTPAID" && !line.isIncluded);
  });
  // A planned period always keeps a live row: a row under other keys in a planned period is cancelled only when a live
  // current-key row stands beside it, never when it is the only thing that bills the period (several earlier rows, or the
  // current row cancelled).
  const planned = new Set(expected.map((entry) => entry.feeLineId + "|" + entry.billingPeriodKey));
  const inPlanned = stale.filter((row) => planned.has(row.feeLineId + "|" + row.billingPeriodKey));
  const covered = await findPeriodsWithCurrentRow(tx, inPlanned);
  const cancellable = stale.filter((row) => {
    const key = row.feeLineId + "|" + row.billingPeriodKey;
    return !planned.has(key) || covered.has(key);
  });
  if (cancellable.length === 0) return 0;
  return cancelOpenOccurrences(tx, cancellable.map((row) => row.id), SCHEDULE_REPLACED_REASON);
}
