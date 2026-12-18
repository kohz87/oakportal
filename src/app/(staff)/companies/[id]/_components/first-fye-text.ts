import { firstFyeDay, type StoredFinancialPeriod } from "@/lib/companies/first-fye-day";
import { dateText } from "@/lib/labels/date-text";

export type { StoredFinancialPeriod };

// The first financial year end as "31 Dec 2025" (the rule is firstFyeDay's), or "Not recorded".
export function firstFyeText(
  incorporationDate: string | Date | null | undefined,
  day: number | null,
  month: number | null,
  storedPeriods: readonly StoredFinancialPeriod[] = [],
): string {
  const end = firstFyeDay(incorporationDate, day, month, storedPeriods);
  return end ? dateText(end) : "Not recorded";
}
