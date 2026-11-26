import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { formatDate } from "@/lib/time/format-date";

// A YYYY-MM-DD day key as "25 Nov 2026", or an empty string.
export function formatDayKey(dayKey: string | null | undefined): string {
  if (!dayKey) return "";
  return formatDate(dayKeyToDbDate(dayKey));
}
