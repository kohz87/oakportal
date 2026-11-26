import { addDays, singaporeDay } from "./scoped-day";

// Weeks run Monday to Sunday. A date-only value's UTC weekday is its calendar weekday.
export function endOfWeek(day: Date): Date {
  const weekday = day.getUTCDay();
  const daysToSunday = weekday === 0 ? 0 : 7 - weekday;
  return addDays(day, daysToSunday);
}

// Today through the Sunday of this week.
export function dueThisWeekRange(now: Date): { gte: Date; lte: Date } {
  const today = singaporeDay(now);
  return { gte: today, lte: endOfWeek(today) };
}

// Due dates before this day are overdue.
export function overdueBefore(now: Date): Date {
  return singaporeDay(now);
}
