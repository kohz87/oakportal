import { addCalendarDays } from "@/lib/deadlines/add-calendar-days";
import { compareDateOnly } from "@/lib/deadlines/compare-date-only";
import { parseDateOnly } from "@/lib/deadlines/parse-date-only";
import type { DateOnly } from "@/lib/deadlines/types";
import { financialYearEndInYear } from "./financial-year-end-in-year";
import { isValidFye } from "./is-valid-fye";
import { normalYearOfAssessment } from "./normal-year-of-assessment";
import { spansOverlap, type Span } from "./spans-overlap";
import type {
  CompanyPeriodFacts,
  FinancialPeriodFact,
  FinancialPeriodPlan,
  PeriodReviewReason,
  PlannedFinancialPeriod,
} from "./period-types";

// Plans every financial period whose end falls in [fromEnd, toEnd]. Confirmed periods are authoritative;
// derived periods fill the rest. A period that the FYE cannot explain is returned provisional with a reason.
export function planFinancialPeriods(facts: CompanyPeriodFacts, fromEnd: DateOnly, toEnd: DateOnly): FinancialPeriodPlan {
  parseDateOnly(fromEnd);
  parseDateOnly(toEnd);
  const confirmed: FinancialPeriodFact[] = [...(facts.confirmedPeriods ?? [])]
    .map((period) => {
      parseDateOnly(period.start);
      parseDateOnly(period.end);
      return { ...period, source: "CONFIRMED" as const };
    })
    .sort((left, right) => compareDateOnly(left.end, right.end));

  const planned: PlannedFinancialPeriod[] = confirmed
    .filter((period) => compareDateOnly(period.end, fromEnd) >= 0 && compareDateOnly(period.end, toEnd) <= 0)
    .map((period) => {
      const explicit = period.yearsOfAssessment?.filter((year) => Number.isSafeInteger(year)) ?? [];
      const yearsOfAssessment = explicit.length > 0
        ? [...new Set(explicit)].sort((left, right) => left - right)
        : [normalYearOfAssessment(period.end)];
      return {
        ...period,
        yearsOfAssessment,
        provisional: false,
        reviewReasons: (yearsOfAssessment.length > 1 ? ["MULTIPLE_YEARS_OF_ASSESSMENT"] : []) as PeriodReviewReason[],
      };
    });

  const month = facts.financialYearEndMonth;
  const day = facts.financialYearEndDay;
  if (!isValidFye(month, day)) {
    return { periods: planned, missingFinancialYearEnd: planned.length === 0 };
  }

  const fyeMonth = month as number;
  const fyeDay = day as number;
  const incorporation = facts.incorporationDate ?? null;
  if (incorporation) parseDateOnly(incorporation);

  const firstYear = Number(fromEnd.slice(0, 4)) - 1;
  const lastYear = Number(toEnd.slice(0, 4)) + 1;
  for (let year = firstYear; year <= lastYear; year += 1) {
    const end = financialYearEndInYear(year, fyeMonth, fyeDay);
    const previousEnd = financialYearEndInYear(year - 1, fyeMonth, fyeDay);
    let start = addCalendarDays(previousEnd, 1);
    const reviewReasons: PeriodReviewReason[] = [];

    if (compareDateOnly(end, fromEnd) < 0 || compareDateOnly(end, toEnd) > 0) continue;
    // No obligation for a period that ended before the company existed.
    if (incorporation && compareDateOnly(end, incorporation) < 0) continue;
    if (incorporation && compareDateOnly(start, incorporation) <= 0) {
      start = incorporation;
      reviewReasons.push("FIRST_FINANCIAL_PERIOD_UNCONFIRMED");
    }

    const candidate: Span = { start, end };
    const covering = confirmed.filter((period) => spansOverlap(period, candidate));
    if (covering.length > 0) {
      // A confirmed period that ends inside this derived period means the FYE changed. Keep the remainder
      // visible as a provisional gap period.
      const lastCoveredEnd = covering.reduce<DateOnly>(
        (latest, period) => (compareDateOnly(period.end, latest) > 0 ? period.end : latest),
        covering[0]!.end,
      );
      if (compareDateOnly(lastCoveredEnd, end) >= 0) continue;
      start = addCalendarDays(lastCoveredEnd, 1);
      reviewReasons.push("FINANCIAL_PERIOD_GAP_AFTER_FYE_CHANGE");
    }

    planned.push({
      id: null,
      start,
      end,
      source: "DERIVED",
      yearsOfAssessment: [normalYearOfAssessment(end)],
      provisional: true,
      reviewReasons: reviewReasons.length > 0 ? [...reviewReasons, "YEAR_OF_ASSESSMENT_UNCONFIRMED"] : reviewReasons,
    });
  }

  planned.sort((left, right) => compareDateOnly(left.end, right.end));
  return { periods: planned, missingFinancialYearEnd: false };
}
