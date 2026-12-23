import type { EnvelopeView } from "./envelope-types";
import { unrecordedMailIds } from "./unrecorded-mail-ids";

// The action is any text, so the agreement card can pass the trail it loads too.
type MailEvent = Pick<EnvelopeView["events"][number], "recipientId" | "mail" | "notEmailed" | "handedOver" | "mailDue"> & { action: string };

// Signers whose invitation only reached the local outbox, because email is not set up here, and who have had no email since.
// includeFailed adds those whose invitation failed or is not recorded: no email is known to have brought their link.
export function notEmailedIds(events: readonly MailEvent[] = [], includeFailed = false): Set<string> {
  const ids = includeFailed ? unrecordedMailIds(events) : new Set<string>();
  for (const event of events) {
    if (event.recipientId && event.action === "EMAIL_FAILED" && event.mail === "invite" && (includeFailed || event.notEmailed)) ids.add(event.recipientId);
  }
  const mailed = ["LINK_RESENT", "MANUAL_REMINDER_SENT", "REMINDER_SENT", "EXPIRY_REMINDER_SENT"];
  for (const event of events) {
    if (event.recipientId && mailed.includes(event.action) && !event.notEmailed && !event.handedOver) ids.delete(event.recipientId);
  }
  return ids;
}
