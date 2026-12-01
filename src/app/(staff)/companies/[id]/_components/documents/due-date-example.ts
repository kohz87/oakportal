import { formatDate } from "@/lib/time/format-date";

const DAYS_AHEAD = 14;

// An example for the Due box: a day two weeks after today, as the box shows dates ("15 Dec 2026"), so the example is always a real future day.
export function dueDateExample(now: Date): string {
  return "e.g. " + formatDate(new Date(now.getTime() + DAYS_AHEAD * 24 * 60 * 60 * 1000));
}
