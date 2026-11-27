import { daysBetween } from "@/lib/time/days-between";
import { formatDate } from "@/lib/time/format-date";

// The form header's "updated 7 days ago": today, yesterday, then days up to a month, after that the plain date.
export function formatUpdatedAgo(updatedAt: Date, now: Date = new Date()): string {
  const days = -daysBetween(now, updatedAt);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days <= 30) return days + " days ago";
  return formatDate(updatedAt);
}
