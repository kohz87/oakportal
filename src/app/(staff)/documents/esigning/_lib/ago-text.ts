import { daysBetween } from "@/lib/time/days-between";

// "today", "1 day ago" or "N days ago", counted in Singapore calendar days.
export function agoText(at: Date, now: Date): string {
  const days = daysBetween(at, now);
  if (days <= 0) return "today";
  return days === 1 ? "1 day ago" : days + " days ago";
}
