import { formatDayKey } from "./format-day-key";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// "Sun 9 Aug 2026". The weekday is read from the calendar day itself, not from the machine clock.
export function holidayDayLabel(dayKey: string): string {
  const weekday = WEEKDAYS[new Date(dayKey + "T00:00:00Z").getUTCDay()];
  return weekday + " " + formatDayKey(dayKey);
}
