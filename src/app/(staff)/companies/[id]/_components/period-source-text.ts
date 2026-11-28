import type { FinancialPeriodRow } from "@/server/companies/list-financial-periods";

// Where a financial period came from, in plain words.
export function periodSourceText(row: FinancialPeriodRow): string {
  if (row.imported) return "Imported";
  if (row.kept) return "Kept at year-end change";
  return row.source === "CONFIRMED" ? "Confirmed" : "From year end";
}
