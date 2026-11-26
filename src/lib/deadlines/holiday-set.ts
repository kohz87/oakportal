import { singaporeDayKey } from "./singapore-day-key";
import type { DateOnly } from "./types";

// Holidays as Singapore calendar dates, for fast lookup.
export function holidaySet(holidays: readonly Date[]): ReadonlySet<DateOnly> {
  return new Set(holidays.map((holiday) => singaporeDayKey(holiday)));
}
