import { formatDate } from "./format-date";
import { relativeDayLabel } from "./relative-day-label";

// Lists, activity and audit: "Today", "Yesterday", "Thu 26 Nov"; the absolute "25 Nov 2026" beyond a week.
// Forms, PDFs and exports keep formatDate.
export function formatRelativeDate(d: Date, now: Date = new Date()): string {
  return relativeDayLabel(d, now) ?? formatDate(d);
}
