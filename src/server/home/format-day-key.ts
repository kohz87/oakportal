import { formatDate } from "@/lib/time/format-date";

// "25 Nov 2026" for a "YYYY-MM-DD" day key.
export function formatDayKey(dayKey: string): string {
  return formatDate(new Date(dayKey + "T00:00:00Z"));
}
