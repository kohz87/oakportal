import { parseDateOnly } from "./parse-date-only";
import type { DateOnly } from "./types";
import { utcDate } from "./utc-date";

// Singapore business days: Monday to Friday, not a public holiday.
export function isBusinessDay(value: DateOnly, holidays: ReadonlySet<DateOnly>): boolean {
  const parts = parseDateOnly(value);
  const weekday = utcDate(parts.year, parts.month - 1, parts.day).getUTCDay();
  return weekday !== 0 && weekday !== 6 && !holidays.has(value);
}
