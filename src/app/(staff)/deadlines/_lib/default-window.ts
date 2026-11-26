import type { DayRange } from "./day-range";
import { lastDayKey } from "./last-day-key";
import { splitMonth } from "./split-month";

// Three calendar months from the month of today (a "YYYY-MM-DD" Singapore day key), inclusive.
export function defaultWindow(todayKey: string): DayRange {
  const monthKey = todayKey.slice(0, 7);
  const [year, month] = splitMonth(monthKey);
  return { from: monthKey + "-01", to: lastDayKey(year, month - 1 + 2) };
}
