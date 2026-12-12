import type { EnvelopeView } from "./envelope-types";

// Signers whose invitation only reached the local outbox, because email is not set up here, and who have had no email since.
export function notEmailedIds(events: EnvelopeView["events"] = []): Set<string> {
  const ids = new Set<string>();
  for (const event of events) {
    if (event.recipientId && event.action === "EMAIL_FAILED" && event.mail === "invite" && event.notEmailed) ids.add(event.recipientId);
  }
  const mailed = ["LINK_RESENT", "MANUAL_REMINDER_SENT", "REMINDER_SENT", "EXPIRY_REMINDER_SENT"];
  for (const event of events) {
    if (event.recipientId && mailed.includes(event.action) && !event.notEmailed) ids.delete(event.recipientId);
  }
  return ids;
}
