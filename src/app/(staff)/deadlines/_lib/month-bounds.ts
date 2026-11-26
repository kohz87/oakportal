import type { DayRange } from "./day-range";
import { lastDayKey } from "./last-day-key";
import { splitMonth } from "./split-month";

// First and last day of one "YYYY-MM" month.
export function monthBounds(monthKey: string): DayRange {
  const [year, month] = splitMonth(monthKey);
  return { from: monthKey + "-01", to: lastDayKey(year, month - 1) };
}
