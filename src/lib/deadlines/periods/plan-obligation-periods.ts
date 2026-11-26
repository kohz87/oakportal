import { assessmentYearKey } from "./assessment-year-key";
import { financialPeriodKey } from "./financial-period-key";
import type { ObligationBasis, PlannedFinancialPeriod, PlannedObligationPeriod } from "./period-types";
import { compareDateOnly } from "@/lib/deadlines/compare-date-only";

// Groups planned financial periods into obligation periods for one basis.
// FINANCIAL_PERIOD: one obligation period per financial period, keyed FY<end>.
// YEAR_OF_ASSESSMENT: financial periods grouped by the year(s) they are assigned to, keyed YA<year>.
export function planObligationPeriods(
  basis: ObligationBasis,
  financialPeriods: PlannedFinancialPeriod[],
): PlannedObligationPeriod[] {
  if (basis === "FINANCIAL_PERIOD") {
    return financialPeriods.map((period) => ({
      periodKey: financialPeriodKey(period.end),
      basis,
      start: period.start,
      end: period.end,
      yearOfAssessment: period.yearsOfAssessment.length === 1 ? (period.yearsOfAssessment[0] ?? null) : null,
      financialPeriods: [{ start: period.start, end: period.end, source: period.source, id: period.id ?? null }],
      provisional: period.provisional,
      reviewReasons: [...period.reviewReasons],
    }));
  }

  const byYear = new Map<number, PlannedObligationPeriod>();
  for (const period of financialPeriods) {
    for (const yearOfAssessment of period.yearsOfAssessment) {
      const segment = { start: period.start, end: period.end, source: period.source, id: period.id ?? null };
      const existing = byYear.get(yearOfAssessment);
      if (!existing) {
        byYear.set(yearOfAssessment, {
          periodKey: assessmentYearKey(yearOfAssessment),
          basis,
          start: period.start,
          end: period.end,
          yearOfAssessment,
          financialPeriods: [segment],
          provisional: period.provisional,
          reviewReasons: [...period.reviewReasons],
        });
        continue;
      }
      existing.financialPeriods.push(segment);
      if (compareDateOnly(period.start, existing.start) < 0) existing.start = period.start;
      if (compareDateOnly(period.end, existing.end) > 0) existing.end = period.end;
      existing.provisional = existing.provisional || period.provisional;
      for (const reason of period.reviewReasons) {
        if (!existing.reviewReasons.includes(reason)) existing.reviewReasons.push(reason);
      }
    }
  }
  return [...byYear.values()].sort((left, right) => (left.yearOfAssessment ?? 0) - (right.yearOfAssessment ?? 0));
}
