import { formatDate } from "@/lib/time/format";

// A "YYYY-MM-DD" day as a readable date.
export function dayLabel(day: string): string {
  return formatDate(new Date(day + "T00:00:00.000Z"));
}
