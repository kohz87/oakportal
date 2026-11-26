import { holidaySet } from "./holiday-set";
import { isBusinessDay } from "./is-business-day";
import { shiftDayKey } from "./shift-day-key";
import { singaporeDayKey } from "./singapore-day-key";
import { singaporeMidnight } from "./singapore-midnight";

// Longest run of non-business days the search walks. Weekends and public holidays never come close to this.
const MAX_SEARCH_DAYS = 366;

// The last business day strictly before the given Singapore day, at midnight SGT.
export function previousBusinessDay(date: Date, holidays: readonly Date[], weekendDays: readonly number[] = [0, 6]): Date {
  const holidayDays = holidaySet(holidays);
  let key = singaporeDayKey(date);
  for (let step = 0; step < MAX_SEARCH_DAYS; step += 1) {
    key = shiftDayKey(key, -1);
    if (isBusinessDay(key, holidayDays, weekendDays)) return singaporeMidnight(key);
  }
  throw new RangeError("No business day found within the search bound.");
}
