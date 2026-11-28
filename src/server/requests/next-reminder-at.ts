import { DAY_MS } from "@/lib/time/ms-constants";

// The time of the next reminder, a whole number of days after the given moment.
export function nextReminderAt(from: Date, everyDays: number): Date {
  return new Date(from.getTime() + everyDays * DAY_MS);
}
