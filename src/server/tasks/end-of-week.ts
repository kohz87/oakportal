import { addStoredDays } from "@/lib/deadlines/add-stored-days";

// Weeks run Monday to Sunday. A date-only value's UTC weekday is its calendar weekday.
export function endOfWeek(day: Date): Date {
  const weekday = day.getUTCDay();
  const daysToSunday = weekday === 0 ? 0 : 7 - weekday;
  return addStoredDays(day, daysToSunday);
}
