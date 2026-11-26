import { singaporeDayKey } from "./singapore-day-key";

// A business day is a Singapore calendar day that is neither a weekend day nor a holiday. weekendDays use JS weekday numbers (0 = Sunday, 6 = Saturday). Holidays match by Singapore calendar day, so a midnight-SGT instant and a UTC-midnight database date for the same day both match.
export function isSgBusinessDay(date: Date, holidays: readonly Date[], weekendDays: readonly number[] = [0, 6]): boolean {
  const key = singaporeDayKey(date);
  const weekday = new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10)))).getUTCDay();
  if (weekendDays.includes(weekday)) return false;
  return !holidays.some((holiday) => singaporeDayKey(holiday) === key);
}
