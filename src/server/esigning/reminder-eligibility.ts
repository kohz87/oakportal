import { nextReminderAt } from "./next-reminder-at";

export interface ReminderCandidate {
  id: string;
  name: string;
  email: string | null;
  status: string;
  lastReminderAt: Date | null;
}

export interface ReminderPlan {
  // invitation: no earlier email is known to have reached this address, so this is not a reminder to them.
  send: { id: string; name: string; email: string; invitation?: true }[];
  skipped: { id: string; name: string; reason: string; nextAt: Date | null }[];
}

// Who a manual reminder emails and who it skips, with the reason. Signed and declined signers are not waiting; a queued signer
// waits for an earlier one; a signer is emailed at most once an hour, so one reminded within the hour is skipped until it is due.
export function reminderEligibility(signers: ReminderCandidate[], now: Date): ReminderPlan {
  const plan: ReminderPlan = { send: [], skipped: [] };
  for (const signer of signers) {
    if (signer.status === "SIGNED") {
      plan.skipped.push({ id: signer.id, name: signer.name, reason: "Already signed", nextAt: null });
      continue;
    }
    if (signer.status === "DECLINED") {
      plan.skipped.push({ id: signer.id, name: signer.name, reason: "Declined", nextAt: null });
      continue;
    }
    if (signer.status === "QUEUED") {
      plan.skipped.push({ id: signer.id, name: signer.name, reason: "Waiting for an earlier signer", nextAt: null });
      continue;
    }
    if (!signer.email) {
      plan.skipped.push({ id: signer.id, name: signer.name, reason: "No email address", nextAt: null });
      continue;
    }
    const nextAt = nextReminderAt(signer.lastReminderAt, now);
    if (nextAt) {
      plan.skipped.push({ id: signer.id, name: signer.name, reason: "Emailed in the last hour", nextAt });
      continue;
    }
    plan.send.push({ id: signer.id, name: signer.name, email: signer.email });
  }
  return plan;
}
