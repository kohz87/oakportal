
// A signer is emailed a reminder or resend at most once an hour, whichever way it is started.
export const REMINDER_GAP_MS = 60 * 60 * 1000;

// When a signer can next be reminded: null when it can be now (never reminded, or the last reminder is an hour old or more).
export function nextReminderAt(lastReminderAt: Date | null, now: Date): Date | null {
  if (lastReminderAt === null) return null;
  const next = lastReminderAt.getTime() + REMINDER_GAP_MS;
  if (next <= now.getTime()) return null;
  return new Date(next);
}
