import { formatDayKey } from "@/lib/time/format-day-key";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// "Wed 25 Nov 2026" for a "YYYY-MM-DD" day key.
export function formatDayLabel(dayKey: string): string {
  const weekday = WEEKDAYS[new Date(dayKey + "T00:00:00Z").getUTCDay()] ?? "";
  return weekday + " " + formatDayKey(dayKey);
}
