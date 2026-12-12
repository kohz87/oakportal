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
  // The "sent" event is written before its mail goes out: the invitation, or the reminder or resend that had to make the link.
  // Where that mail failed or is in doubt, it only says the link was made.
  const doubted = new Set(envelope.events.filter((event) => event.action !== "SENT" && event.mail).map((event) => event.recipientId + "|" + event.mail));
  // Links staff share are created, never sent.
  const shared = envelope.deliveryMethod === "SHARE_LINK";
  const rows = events.map((event) => ({
    title:
      event.action === "SENT" && (shared || doubted.has(event.recipientId + "|" + (event.mail ?? "invite")))
        ? "Signing link created"
        : eventLabel(event.action, event.change, event.mail, event.maybeSent, event.notEmailed, event.invitation, event.noLinks, event),
    // A completion copy to an extra address has no recipient: its address is named instead.
    subtitle: [formatRelativeDateTime(event.createdAt), event.recipientId ? names.get(event.recipientId) : event.to].filter(Boolean).join(" · "),
    draftChange: event.action === "CORRECTED" && event.change !== "unlocked" && event.change !== "email",
  }));
  return <AuditTrailPanel rows={rows} />;
}
