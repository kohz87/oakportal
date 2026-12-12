import { nextScheduledReminder } from "./public/next-scheduled-reminder";
import type { ReminderHistory } from "./public/load-reminder-history";

export interface NextReminderInput {
  now: Date;
  envelope: {
    status: string;
    deliveryMethod: string;
    expiresAt: Date | null;
    reminderFrequencyDays: number | null;
    reminderMaxCount: number | null;
    expiryWarningDays: number | null;
  };
  signers: readonly {
    id: string;
    status: string;
    email: string | null;
    hasLink: boolean;
    lastReminderAt: Date | null;
    updatedAt: Date;
  }[];
  history: ReadonlyMap<string, ReminderHistory>;
  /** Signers with a reminder recorded while email was not set up. */
  unsentOnce: ReadonlySet<string>;
  /** A public base address is set, so signing links can be made. */
  linksAvailable: boolean;
}

// The next automatic reminder to a signer of an open envelope, as the daily job would send it. It mirrors the skips of the job
// (send-due-signing-reminders) and then asks nextScheduledReminder, so the list and the job cannot disagree. Null when none is coming.
export function envelopeNextReminder(input: NextReminderInput): Date | null {
  const { now, envelope } = input;
  if (envelope.status !== "SENT" && envelope.status !== "IN_PROGRESS")
    return null;
  if (envelope.deliveryMethod !== "EMAIL" || !input.linksAvailable) return null;
  // The job's own falsy test: a zero frequency with a warning set still counts as set, so the raw values are passed on below.
  if (!envelope.reminderFrequencyDays && !envelope.expiryWarningDays)
    return null;
  if (
    envelope.expiresAt !== null &&
    envelope.expiresAt.getTime() <= now.getTime()
  )
    return null;
  let earliest: Date | null = null;
  for (const signer of input.signers) {
    if (signer.status !== "NOTIFIED" && signer.status !== "VIEWED") continue;
    if (!signer.email || !signer.hasLink) continue;
    const past = input.history.get(signer.id);
    const at = nextScheduledReminder({
      now,
      lastReminderAt: signer.lastReminderAt,
      updatedAt: signer.updatedAt,
      frequencyDays:
        input.unsentOnce.has(signer.id) && !envelope.reminderMaxCount
          ? null
          : envelope.reminderFrequencyDays,
      maxCount: envelope.reminderMaxCount,
      regularCount: past?.regularCount ?? 0,
      expiresAt: envelope.expiresAt,
      warningDays: envelope.expiryWarningDays,
      expirySent: past?.expirySent ?? false,
    });
    if (at && (earliest === null || at.getTime() < earliest.getTime()))
      earliest = at;
  }
  return earliest;
}
