import { singaporeDateOnlyOf } from "./singapore-date-only-of";
import type { DateOnly } from "./types";

// Holidays as Singapore calendar dates, for fast lookup.
export function holidaySet(holidays: Date[]): ReadonlySet<DateOnly> {
  return new Set(holidays.map((holiday) => singaporeDateOnlyOf(holiday)));
}
