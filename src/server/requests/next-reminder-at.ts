const DAY_MS = 24 * 60 * 60 * 1000;

// The time of the next reminder, a whole number of days after the given moment.
export function nextReminderAt(from: Date, everyDays: number): Date {
  return new Date(from.getTime() + everyDays * DAY_MS);
}
