import type { FinancialPeriodRow } from "@/server/companies/list-financial-periods";

// Why a period needs a look, or null when it does not.
export function periodCheckText(row: FinancialPeriodRow): string | null {
  if (row.reasons.includes("FIRST_FINANCIAL_PERIOD_UNCONFIRMED")) return "First period not confirmed";
  if (row.reasons.includes("FINANCIAL_PERIOD_GAP_AFTER_FYE_CHANGE")) return "After a year-end change";
  return row.kept ? "Check the dates" : null;
}
