import { formatDateTime } from "@/lib/time/format";

// A stored review date (an ISO text) as day-first Singapore time, or null when it is missing or not a date.
export function aiReviewDateText(value: string | null): string | null {
  if (value === null) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : formatDateTime(date);
}
