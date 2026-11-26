import { formatDate } from "@/lib/time/format";

// "9 Aug 2026" for a Singapore calendar day ("YYYY-MM-DD").
export function formatDayKey(dayKey: string): string {
  return formatDate(new Date(dayKey + "T00:00:00+08:00"));
}
