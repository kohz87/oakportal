import type { EnvelopeView } from "./envelope-types";

// The action is any text, so the agreement card can pass the trail it loads too.
type MailEvent = Pick<EnvelopeView["events"][number], "recipientId" | "mail" | "notEmailed" | "handedOver" | "mailDue"> & { action: string; createdAt?: Date };

const SIGNING_MAILS: readonly (string | null)[] = ["invite", "reminder", "resend"];
const LATER_MAILS = ["LINK_RESENT", "MANUAL_REMINDER_SENT", "REMINDER_SENT", "EXPIRY_REMINDER_SENT"];
const USED_LINK = ["VIEWED", "CONSENTED", "ACCESS_CODE_SENT", "SIGNED"];

// Signers whose invitation was due and has no outcome in the trail, oldest first: the server ended after the envelope was marked sent and before the
// email was recorded. Any recorded outcome clears it, but a later mail that never left (email is not set up) does not, and so does the signer
// using the link. Envelopes sent before outcomes were recorded carry no mailDue, so nothing is said of them. sentBefore leaves out links made after
// that moment, whose email may be on its way right now.
export function unrecordedMailIds(events: readonly MailEvent[] = [], sentBefore?: Date): Set<string> {
  const ids = new Set<string>();
  for (const event of events) {
    const id = event.recipientId;
    if (!id) continue;
    if (event.action === "SENT" && event.mailDue) {
      if (!sentBefore || !event.createdAt || event.createdAt < sentBefore) ids.add(id);
      continue;
    }
    const isMail = LATER_MAILS.includes(event.action) || ((event.action === "EMAIL_SENT" || event.action === "EMAIL_FAILED") && SIGNING_MAILS.includes(event.mail));
    const recorded = isMail && !event.handedOver && (event.mail === "invite" || !event.notEmailed);
    if (recorded || USED_LINK.includes(event.action)) ids.delete(id);
  }
  return ids;
}
