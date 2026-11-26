import { parseDateOnly } from "./parse-date-only";
import type { DateOnly } from "./types";
import { utcDate } from "./utc-date";

// The one business-day test. A business day is a Singapore calendar day (YYYY-MM-DD) that is neither a weekend day nor a holiday.
// weekendDays use JS weekday numbers (0 = Sunday, 6 = Saturday). Holidays are Singapore calendar days (see holidaySet).
export function isBusinessDay(value: DateOnly, holidays: ReadonlySet<DateOnly>, weekendDays: readonly number[] = [0, 6]): boolean {
  const parts = parseDateOnly(value);
  const weekday = utcDate(parts.year, parts.month - 1, parts.day).getUTCDay();
  return !weekendDays.includes(weekday) && !holidays.has(value);
}
