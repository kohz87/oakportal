import type { EnvelopeView } from "./envelope-types";

type Mailed = Pick<EnvelopeView, "deliveryMethod"> & { recipients: readonly { id: string; email?: string | null }[]; events: readonly { action: string; recipientId: string | null; change?: string | null; mail?: string | null; notEmailed?: boolean; handedOver?: boolean }[] };

const LATER_MAILS = ["EMAIL_SENT", "LINK_RESENT", "MANUAL_REMINDER_SENT", "REMINDER_SENT", "EXPIRY_REMINDER_SENT"];

// Whom an envelope set to go by email could not reach that way, as the trail has no row about it: whoever has no address, which only passes where email is not set up, and, while it is not (mailOff), whoever got an address after
// sending and no email since.
export function withoutEmailIds({ deliveryMethod, recipients, events }: Mailed, mailOff: boolean): Set<string> {
  const ids = new Set<string>();
  if (deliveryMethod !== "EMAIL") return ids;
  if (mailOff) {
    for (const event of events) {
      if (!event.recipientId) continue;
      if (event.action === "CORRECTED" && event.change === "email") ids.add(event.recipientId);
      else if (LATER_MAILS.includes(event.action) && event.mail !== "completion" && !event.notEmailed && !event.handedOver) ids.delete(event.recipientId);
    }
  }
  for (const { id, email } of recipients) if (email === null || email === "") ids.add(id);
  return ids;
}
