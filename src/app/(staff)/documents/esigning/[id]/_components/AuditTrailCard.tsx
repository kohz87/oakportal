import { formatRelativeDateTime } from "@/lib/time/format";
import type { EnvelopeView } from "../_lib/envelope-types";
import { eventLabel } from "../_lib/envelope-event-label";
import { AuditTrailPanel } from "./AuditTrailPanel";

// Signer events, oldest first, with the signer each concerns. Repeated draft edits are behind the card's "…".
export function AuditTrailCard({ envelope }: { envelope: EnvelopeView }) {
  const names = new Map(envelope.recipients.map((recipient) => [recipient.id, recipient.name]));
  // The envelope-level "sent" event repeats the per-signer ones, so it is dropped when signers have their own.
  const perSigner = envelope.events.some((event) => event.action === "SENT" && event.recipientId);
  const events = envelope.events.filter((event) => !(perSigner && event.action === "SENT" && !event.recipientId));
  const rows = events.map((event) => ({
    title: eventLabel(event.action, event.change),
    subtitle: formatRelativeDateTime(event.createdAt) + (event.recipientId && names.get(event.recipientId) ? " · " + names.get(event.recipientId) : ""),
    draftChange: event.action === "CORRECTED" && event.change !== "unlocked" && event.change !== "email",
  }));
  return <AuditTrailPanel rows={rows} />;
}
