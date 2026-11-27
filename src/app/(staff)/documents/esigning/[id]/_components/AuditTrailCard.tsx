import { formatRelativeDateTime } from "@/lib/time/format";
import type { EnvelopeView } from "../_lib/envelope-types";
import { eventLabel } from "../_lib/envelope-event-label";
import { AuditTrailPanel } from "./AuditTrailPanel";

// Signer events, oldest first, with the signer each concerns. Repeated draft edits are behind the card's "…".
export function AuditTrailCard({ envelope }: { envelope: EnvelopeView }) {
  const names = new Map(envelope.recipients.map((recipient) => [recipient.id, recipient.name]));
  const rows = envelope.events.map((event) => ({
    title: eventLabel(event.action, event.change),
    subtitle: formatRelativeDateTime(event.createdAt) + (event.recipientId && names.get(event.recipientId) ? " · " + names.get(event.recipientId) : ""),
    draftChange: event.action === "CORRECTED" && event.change !== "unlocked",
  }));
  return <AuditTrailPanel rows={rows} />;
}
