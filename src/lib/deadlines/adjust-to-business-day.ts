import { holidaySet } from "./holiday-set";
import { isBusinessDay } from "./is-business-day";
import { nextBusinessDay } from "./next-business-day";
import { previousBusinessDay } from "./previous-business-day";
import { singaporeDayKey } from "./singapore-day-key";
import { singaporeMidnight } from "./singapore-midnight";

// Moves a day that falls on a weekend or holiday to a business day. NONE (or null) keeps the day. The BusinessDayAdjustment enum is NONE, PREVIOUS or NEXT; any other value throws so a typo never silently skips the adjustment.
export function adjustToBusinessDay(
  date: Date,
  adjustment: string | null,
  holidays: readonly Date[],
  weekendDays: readonly number[] = [0, 6],
): Date {
  const day = singaporeMidnight(singaporeDayKey(date));
  if (adjustment === null || adjustment === "NONE") return day;
  if (adjustment !== "NEXT" && adjustment !== "PREVIOUS") {
    throw new RangeError(`Unknown business-day adjustment: ${adjustment}`);
  }
  if (isBusinessDay(singaporeDayKey(day), holidaySet(holidays), weekendDays)) return day;
  return adjustment === "NEXT"
    ? nextBusinessDay(day, holidays, weekendDays)
    : previousBusinessDay(day, holidays, weekendDays);
}
