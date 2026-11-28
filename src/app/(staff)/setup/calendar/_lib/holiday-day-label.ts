import { formatDayKey } from "@/lib/time/format-day-key";

// The holiday date as the mockup shows it, "27 May 2026" (the weekday is not shown: it wrapped the narrow cells).
export function holidayDayLabel(dayKey: string): string {
  return formatDayKey(dayKey);
}
