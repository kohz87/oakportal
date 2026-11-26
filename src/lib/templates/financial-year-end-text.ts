import { MONTHS } from "@/lib/time/format-constants";

// "31 Dec" from the stored day and month, or null when either is missing.
export function financialYearEndText(day: number | null, month: number | null): string | null {
  if (day === null || month === null || month < 1 || month > 12) return null;
  return String(day) + " " + MONTHS[month - 1];
}
