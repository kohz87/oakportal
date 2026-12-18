import { firstFinancialYearEnd } from "@/lib/templates/oak-doc/first-financial-year-end";

export interface StoredFinancialPeriod {
  periodStart: string | Date;
  periodEnd: string | Date;
}

// The company's first financial year end as "YYYY-MM-DD", by the one rule every screen uses: the earliest end among the stored
// periods that start on the incorporation date; otherwise the end the year end day and month give; otherwise null.
export function firstFyeDay(
  incorporationDate: string | Date | null | undefined,
  day: number | null,
  month: number | null,
  storedPeriods: readonly StoredFinancialPeriod[] = [],
): string | null {
  if (!incorporationDate) return null;
  const dayKey = (value: string | Date): string => (typeof value === "string" ? value : value.toISOString()).slice(0, 10);
  const incorporated = dayKey(incorporationDate);
  const ends = storedPeriods
    .filter((period) => dayKey(period.periodStart) === incorporated)
    .map((period) => dayKey(period.periodEnd))
    .sort();
  return ends[0] ?? firstFinancialYearEnd(incorporated, day, month);
}
