import type { EnvelopeView } from "./envelope-types";

const SEND_ACTIONS = ["MANUAL_REMINDER_SENT", "REMINDER_SENT", "EXPIRY_REMINDER_SENT", "LINK_RESENT"];
const SIGNING_MAILS: readonly (string | null)[] = ["invite", "reminder", "resend"];

const USED_LINK = ["CONSENTED", "ACCESS_CODE_SENT", "VIEWED"];

// The signers whose latest signing email failed (failed) or may have failed though it may have gone out (maybeSent), worked out
// from the recorded trail, oldest first, so the notice survives a reload. A later send clears the problem: a send that worked
// clears both, a send that may have gone out moves the signer to maybeSent, and a changed address or the signer using the link
// (consent, or asking for an access code; VIEWED is what imported envelopes hold) clears both.
export function mailProblemIds(events: EnvelopeView["events"]): { failed: Set<string>; maybeSent: Set<string> } {
  const failed = new Set<string>();
  const maybeSent = new Set<string>();
  for (const event of events) {
    if (!event.recipientId) continue;
    const id = event.recipientId;
    const signingMail = SIGNING_MAILS.includes(event.mail);
    const isSend = SEND_ACTIONS.includes(event.action) || (event.action === "EMAIL_SENT" && signingMail);
    if (event.action === "EMAIL_FAILED" && signingMail && !event.notEmailed) {
      failed.add(id);
      maybeSent.delete(id);
    } else if (isSend && event.maybeSent) {
      maybeSent.add(id);
      failed.delete(id);
    } else if (isSend && !event.notEmailed && !event.handedOver) {
      failed.delete(id);
      maybeSent.delete(id);
    } else if (USED_LINK.includes(event.action) || (event.action === "CORRECTED" && event.change === "email")) {
      failed.delete(id);
      maybeSent.delete(id);
    }
  }
  return { failed, maybeSent };
}
