import { DAY_MS } from "@/lib/time/ms-constants";
import { nextReminderAt } from "../next-reminder-at";

export interface DueReminderInput {
  now: Date;
  lastReminderAt: Date | null;
  updatedAt: Date;
  frequencyDays: number | null;
  maxCount: number | null;
  regularCount: number;
  expiresAt: Date | null;
  warningDays: number | null;
  expirySent: boolean;
}

// Which mail the daily job should send a signer now, if any. An expiry reminder is due once, at the first run with the
// warning window open; it ignores the cap and the cadence, and works with regular reminders off (frequencyDays null), but
// still respects the one-hour rule. Pure.
export function dueReminderKind(input: DueReminderInput): "expiry" | "regular" | null {
  const { now, frequencyDays, expiresAt } = input;
  if (expiresAt !== null && expiresAt.getTime() <= now.getTime()) return null;
  if (nextReminderAt(input.lastReminderAt, now) !== null) return null;
  if (input.warningDays !== null && expiresAt !== null && !input.expirySent && expiresAt.getTime() - now.getTime() <= input.warningDays * DAY_MS) {
    return "expiry";
  }
  if (frequencyDays === null) return null;
  const reference = input.lastReminderAt ?? input.updatedAt;
  if (now.getTime() - reference.getTime() < frequencyDays * DAY_MS) return null;
  if (input.maxCount !== null && input.regularCount >= input.maxCount) return null;
  return "regular";
}
