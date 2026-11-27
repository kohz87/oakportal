import { singaporeParts } from "@/lib/time/singapore-parts";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

// A due date with its weekday, "Thu 26 Nov"; another year than this one adds it, "Thu 7 Jan 2027" (the mockup drops the
// current year). Due dates are date-only values stored as UTC midnight (contract 7).
export function weekdayDueLabel(due: Date, now: Date = new Date()): string {
  const base = WEEKDAYS[due.getUTCDay()] + " " + String(due.getUTCDate()) + " " + MONTHS[due.getUTCMonth()];
  return due.getUTCFullYear() === singaporeParts(now).year ? base : base + " " + String(due.getUTCFullYear());
}
