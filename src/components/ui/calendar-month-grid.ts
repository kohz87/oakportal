import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { pad2 } from "@/lib/time/pad-2";

// The 42 day keys (six weeks, Sunday first) that a month shows: from the Sunday on or before its 1st, so the days of the
// neighbouring months fill the first and last rows. Month is 1 to 12.
export function calendarMonthGrid(year: number, month: number): string[] {
  const first = String(year).padStart(4, "0") + "-" + pad2(month) + "-01";
  const weekday = new Date(`${first}T00:00:00Z`).getUTCDay();
  const start = shiftDayKey(first, -weekday);
  return Array.from({ length: 42 }, (_, index) => shiftDayKey(start, index));
}
