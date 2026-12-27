import { formatRelativeDateTime } from "@/lib/time/format";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { SENT_CHANGE_LABELS } from "@/server/esigning/sent-changes";
import { auditPeople } from "../_lib/audit-people";
import type { EnvelopeView } from "../_lib/envelope-types";
import { eventLabel } from "../_lib/envelope-event-label";
import { withoutEmailIds } from "../_lib/without-email-ids";
import { AuditTrailPanel } from "./AuditTrailPanel";

// Signer events, oldest first, with the signer each concerns, and who the list can be filtered by. Repeated draft edits are behind
// the card's "…".
export function AuditTrailCard({ envelope, sendsBy, staffNames, staffEmails }: { envelope: EnvelopeView; sendsBy: string; staffNames: ReadonlyMap<string, string>; staffEmails: ReadonlyMap<string, string> }) {
  const names = new Map(envelope.recipients.map((recipient) => [recipient.id, recipient.name]));
  // The envelope-level "sent" event repeats the per-signer ones, so it is dropped when signers have their own.
  const perSigner = envelope.events.some((event) => event.action === "SENT" && event.recipientId);
  const events = envelope.events.filter((event) => !(perSigner && event.action === "SENT" && !event.recipientId));
  // The "sent" event is written before its mail goes out: the invitation, or the reminder or resend that had to make the link.
  // Where that mail has a row of its own, or none was recorded (mailDue), it only says the link was made.
  const doubted = new Set(envelope.events.filter((event) => event.action !== "SENT" && event.mail).map((event) => event.recipientId + "|" + event.mail));
  // Links staff share are created, never sent.
  const shared = envelope.deliveryMethod === "SHARE_LINK";
  // Nor is one whose signer no email could reach.
  const unreached = withoutEmailIds(envelope, sendsBy !== envelope.deliveryMethod);
  // A repeated draft edit: hidden by the panel until asked for, so the people list is worked out without it too.
  const isDraft = (event: (typeof events)[number]) => event.action === "CORRECTED" && !(event.change && SENT_CHANGE_LABELS[event.change]);
  const { rowPeople, options } = auditPeople({ events: events.map((event) => ({ ...event, draft: isDraft(event) })), recipients: envelope.recipients, staffNames, staffEmails });
  const rows = events.map((event, index) => ({
    title:
      event.action === "SENT" && (shared || event.mailDue || (event.recipientId !== null && unreached.has(event.recipientId)) || doubted.has(event.recipientId + "|" + (event.mail ?? "invite")))
        ? "Signing link created"
        : eventLabel(event.action, event.change, event.mail, event.maybeSent, event.notEmailed, event.invitation, event.noLinks, event),
    // A completion copy to an extra address has no recipient: its address is named instead.
    subtitle: [formatRelativeDateTime(event.createdAt), event.recipientId ? names.get(event.recipientId) : event.to].filter(Boolean).join(" · "),
    tooltip: formatDateTimeSgt(event.createdAt),
    people: rowPeople[index] ?? [],
    draftChange: isDraft(event),
  }));
  return <AuditTrailPanel rows={rows} options={options} />;
}
