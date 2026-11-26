import { toSgMidnight } from "@/lib/deadlines/to-sg-midnight";
import type { ObligationPeriodInput } from "@/lib/deadlines/types";
import type { PlanPeriod } from "./plan-period";

// The obligation period the date engine evaluates for a planned period, or undefined for a rolling (service
// cadence) period. Stored UTC-midnight dates become Singapore midnights.
export function obligationPeriodFromCycle(period: PlanPeriod): ObligationPeriodInput | undefined {
  if (!period.obligation) return undefined;
  return {
    start: toSgMidnight(period.periodStart),
    end: toSgMidnight(period.periodEnd),
    yearOfAssessment: period.yearOfAssessment ?? null,
  };
}
