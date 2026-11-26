import type { BillingFrequency } from "@/generated/prisma/client";
import { CADENCE_MONTHS } from "../billing-constants";
import { addMonthsToDayKey } from "./add-months";
import { prepaidPeriodKey } from "./prepaid-period-key";

export type PrepaidPeriod = {
  billingPeriodKey: string;
  periodStart: string;
  // Prepaid fees are billed on the first day of their period ("In advance").
  expectedDate: string;
};

const MAX_PERIODS = 2000;

// The prepaid billing periods whose expected date falls between from and to (both inclusive).
// CUSTOM has no fixed interval and yields nothing; the coverage check reports it instead. A period starting after endDate
// (a fixed-term service) is never made.
export function enumeratePrepaidPeriods(input: {
  cadence: BillingFrequency;
  startDate: string;
  from: string;
  to: string;
  endDate?: string | null;
}): PrepaidPeriod[] {
  const { cadence, startDate, from, endDate } = input;
  const to = endDate && endDate < input.to ? endDate : input.to;
  if (cadence === "ONE_TIME") {
    if (startDate < from || startDate > to) return [];
    return [{ billingPeriodKey: prepaidPeriodKey(cadence, startDate, startDate), periodStart: startDate, expectedDate: startDate }];
  }
  const interval = CADENCE_MONTHS[cadence];
  if (!interval) return [];
  const periods: PrepaidPeriod[] = [];
  for (let index = 0; index < MAX_PERIODS; index += 1) {
    const periodStart = addMonthsToDayKey(startDate, index * interval);
    if (periodStart > to) break;
    if (periodStart >= from) {
      periods.push({
        billingPeriodKey: prepaidPeriodKey(cadence, periodStart, startDate),
        periodStart,
        expectedDate: periodStart,
      });
    }
  }
  return periods;
}
