import { addMonthsUtc } from "@/lib/deadlines/add-months-utc";
import { storedDayKey as dayKey } from "@/lib/deadlines/stored-day-key";

export type CyclePeriod = { periodKey: string; periodStart: Date; periodEnd: Date };

const MONTHS_PER_CADENCE: Record<string, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  SEMI_ANNUALLY: 6,
  ANNUALLY: 12,
};
const MS_PER_DAY = 86_400_000;

// Periods of a cadence from the service start, up to horizonEnd. ONE_TIME is a single period on the start day.
// AD_HOC and CUSTOM have no automatic periods, so they return none.
export function buildCyclePeriods(input: { cadence: string; startDate: Date; horizonEnd: Date }): CyclePeriod[] {
  const { cadence, startDate, horizonEnd } = input;
  if (cadence === "ONE_TIME") {
    if (startDate > horizonEnd) return [];
    return [{ periodKey: "ONE_TIME:" + dayKey(startDate), periodStart: startDate, periodEnd: startDate }];
  }
  const step = MONTHS_PER_CADENCE[cadence];
  if (step === undefined) return [];
  const periods: CyclePeriod[] = [];
  for (let k = 0; ; k++) {
    const periodStart = addMonthsUtc(startDate, k * step);
    if (periodStart > horizonEnd) break;
    const next = addMonthsUtc(startDate, (k + 1) * step);
    periods.push({
      periodKey: cadence + ":" + dayKey(periodStart),
      periodStart,
      periodEnd: new Date(next.getTime() - MS_PER_DAY),
    });
  }
  return periods;
}
