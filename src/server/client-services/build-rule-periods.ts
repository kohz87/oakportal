import { addMonthsUtc } from "@/lib/deadlines/add-months-utc";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { planFinancialPeriods } from "@/lib/deadlines/periods/plan-financial-periods";
import { planObligationPeriods } from "@/lib/deadlines/periods/plan-obligation-periods";
import type { CompanyPeriodFacts, ObligationBasis } from "@/lib/deadlines/periods/period-types";
import { buildCyclePeriods, type CyclePeriod } from "./build-cycle-periods";

// A cycle period with its obligation metadata. Structurally a CyclePeriod, so the existing plan builder accepts it.
// obligation is true for periods planned from the company's financial periods (the date engine then evaluates them as obligation periods).
export type RulePeriod = CyclePeriod & { yearOfAssessment: number | null; provisional: boolean; obligation: boolean; needsReview: boolean };

export type BuildRulePeriodsInput = {
  basis: ObligationBasis | null;
  facts: CompanyPeriodFacts;
  cadence: string;
  startDate: Date;
  horizonEnd: Date;
};

// Periods ending this far before the service start are planned too: an obligation for a period that ended
// just before the service began can still fall due after it (for example a Form C for the prior FYE).
export const LOOKBACK_MONTHS = 24;

// Basis null keeps the service cadence periods. Otherwise one period per planned obligation period, with
// period ends from startDate minus 24 months up to horizonEnd. Callers filter by due date against the service start.
export function buildRulePeriods(input: BuildRulePeriodsInput): RulePeriod[] {
  const { basis, facts, cadence, startDate, horizonEnd } = input;
  if (basis === null) {
    return buildCyclePeriods({ cadence, startDate, horizonEnd }).map((period) => ({
      ...period,
      yearOfAssessment: null,
      provisional: false,
      obligation: false,
      needsReview: false,
    }));
  }
  const fromEnd = storedDayKey(addMonthsUtc(startDate, -LOOKBACK_MONTHS));
  const toEnd = storedDayKey(horizonEnd);
  const plan = planFinancialPeriods(facts, fromEnd, toEnd);
  return planObligationPeriods(basis, plan.periods).map((period) => ({
    periodKey: period.periodKey,
    periodStart: dayKeyToDbDate(period.start),
    periodEnd: dayKeyToDbDate(period.end),
    yearOfAssessment: period.yearOfAssessment,
    provisional: period.provisional,
    obligation: true,
    // Only a first period nobody confirmed, or the gap after a year-end change, asks for review. Ordinary derived periods do not.
    needsReview: period.reviewReasons.some((r) => r === "FIRST_FINANCIAL_PERIOD_UNCONFIRMED" || r === "FINANCIAL_PERIOD_GAP_AFTER_FYE_CHANGE"),
  }));
}
