import { DAY_MS, HOUR_MS } from "@/lib/time/ms-constants";
import { type DueReminderInput, dueReminderKind } from "./due-reminder-kind";

// The daily job runs at 10:00 Singapore time (register-core-jobs.ts), which is 02:00 UTC.
const RUN_HOUR_UTC = 2;
// Longer than any schedule: an expiry is at most 365 days away.
const MAX_RUNS = 400;

// When the daily job will next mail a signer if nothing changes: the first coming run for which dueReminderKind says a mail is
// due, so a screen and the job cannot disagree. Null when no reminder is coming. Pure.
export function nextScheduledReminder(input: DueReminderInput): Date | null {
  if (input.frequencyDays === null && input.warningDays === null) return null;
  const start = input.now.getTime();
  let run = Math.floor(start / DAY_MS) * DAY_MS + RUN_HOUR_UTC * HOUR_MS;
  if (run <= start) run += DAY_MS;
  for (let i = 0; i < MAX_RUNS; i++, run += DAY_MS) {
    if (input.expiresAt !== null && run >= input.expiresAt.getTime()) return null;
    if (dueReminderKind({ ...input, now: new Date(run) }) !== null) return new Date(run);
  }
  return null;
}
