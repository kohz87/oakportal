import { formatRelativeDateTime } from "@/lib/time/format";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { SENT_CHANGE_LABELS } from "@/server/esigning/sent-changes";
import { auditPeople } from "../_lib/audit-people";
import type { EnvelopeView } from "../_lib/envelope-types";
import { eventLabel } from "../_lib/envelope-event-label";
import { AuditTrailPanel } from "./AuditTrailPanel";

// Signer events, oldest first, with the signer each concerns, and who the list can be filtered by. Repeated draft edits are behind
// the card's "…".
export function AuditTrailCard({ envelope, staffNames }: { envelope: EnvelopeView; staffNames: ReadonlyMap<string, string> }) {
  const names = new Map(envelope.recipients.map((recipient) => [recipient.id, recipient.name]));
  // The envelope-level "sent" event repeats the per-signer ones, so it is dropped when signers have their own.
  const perSigner = envelope.events.some((event) => event.action === "SENT" && event.recipientId);
  const events = envelope.events.filter((event) => !(perSigner && event.action === "SENT" && !event.recipientId));
  // The "sent" event is written before its mail goes out: the invitation, or the reminder or resend that had to make the link.
  // Where that mail failed or is in doubt, it only says the link was made.
  const doubted = new Set(envelope.events.filter((event) => event.action !== "SENT" && event.mail).map((event) => event.recipientId + "|" + event.mail));
  // Links staff share are created, never sent.
  const shared = envelope.deliveryMethod === "SHARE_LINK";
  const { rowPeople, options } = auditPeople({ events, recipients: envelope.recipients, staffNames });
  const rows = events.map((event, index) => ({
    title:
      event.action === "SENT" && (shared || doubted.has(event.recipientId + "|" + (event.mail ?? "invite")))
        ? "Signing link created"
        : eventLabel(event.action, event.change, event.mail, event.maybeSent, event.notEmailed, event.invitation, event.noLinks, event),
    // A completion copy to an extra address has no recipient: its address is named instead.
    subtitle: [formatRelativeDateTime(event.createdAt), event.recipientId ? names.get(event.recipientId) : event.to].filter(Boolean).join(" · "),
    tooltip: formatDateTimeSgt(event.createdAt),
    people: rowPeople[index] ?? [],
    draftChange: event.action === "CORRECTED" && !(event.change && SENT_CHANGE_LABELS[event.change]),
  }));
  return <AuditTrailPanel rows={rows} options={options} />;
}
