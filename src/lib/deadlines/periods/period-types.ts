// Types for period planning: financial periods (FYE to FYE) and the obligation periods built from them.
// Ported from Oakcloud's obligation-periods.ts. All dates are Singapore calendar dates (YYYY-MM-DD).
import type { DateOnly } from "@/lib/deadlines/types";

export type ObligationBasis = "FINANCIAL_PERIOD" | "YEAR_OF_ASSESSMENT";

export type FinancialPeriodSource = "CONFIRMED" | "DERIVED";

export type PeriodReviewReason =
  | "FIRST_FINANCIAL_PERIOD_UNCONFIRMED"
  | "FINANCIAL_PERIOD_GAP_AFTER_FYE_CHANGE"
  | "YEAR_OF_ASSESSMENT_UNCONFIRMED"
  | "MULTIPLE_YEARS_OF_ASSESSMENT";

// A financial period as stored (confirmed) or as supplied to the planner.
export type FinancialPeriodFact = {
  id?: string | null;
  start: DateOnly;
  end: DateOnly;
  // Explicit basis allocation. Empty or undefined means the normal mapping (end year + 1).
  yearsOfAssessment?: number[] | null;
  source: FinancialPeriodSource;
};

// What the planner knows about a company. The FYE day and month are only a preference used to derive periods.
export type CompanyPeriodFacts = {
  financialYearEndMonth?: number | null;
  financialYearEndDay?: number | null;
  incorporationDate?: DateOnly | null;
  confirmedPeriods?: FinancialPeriodFact[];
};

export type PlannedFinancialPeriod = FinancialPeriodFact & {
  yearsOfAssessment: number[];
  provisional: boolean;
  reviewReasons: PeriodReviewReason[];
};

export type FinancialPeriodPlan = {
  periods: PlannedFinancialPeriod[];
  missingFinancialYearEnd: boolean;
};

export type PlannedObligationPeriod = {
  periodKey: string;
  basis: ObligationBasis;
  start: DateOnly;
  end: DateOnly;
  yearOfAssessment: number | null;
  financialPeriods: { start: DateOnly; end: DateOnly; source: FinancialPeriodSource; id: string | null }[];
  provisional: boolean;
  reviewReasons: PeriodReviewReason[];
};
