import { Card, EmptyState, ListRow } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import type { EnvelopeEventView, EnvelopeView } from "../_lib/envelope-types";
import { eventLabel } from "../_lib/envelope-event-label";

// Signer events, oldest first, with the signer each concerns. Repeated draft edits are folded away behind "Show all".
export function AuditTrailCard({ envelope }: { envelope: EnvelopeView }) {
  const names = new Map(envelope.recipients.map((recipient) => [recipient.id, recipient.name]));
  const isDraftChange = (event: EnvelopeEventView) => event.action === "CORRECTED" && event.change !== "unlocked";
  const shown = envelope.events.filter((event) => !isDraftChange(event));
  const hidden = envelope.events.length - shown.length;
  const row = (event: EnvelopeEventView, index: number) => (
    <ListRow
      key={index}
      title={eventLabel(event.action, event.change)}
      subtitle={
        formatDateTime(event.createdAt) +
        (event.recipientId && names.get(event.recipientId) ? " · " + names.get(event.recipientId) : "")
      }
    />
  );
  return (
    <Card title="Audit trail" subtitle="Kept with the completion certificate">
      {envelope.events.length === 0 ? (
        <EmptyState title="No activity yet" />
      ) : (
        <div className="list">
          {shown.map(row)}
          {hidden > 0 ? (
            <details className="esg-more">
              <summary className="foot-note">Show all ({hidden} draft changes)</summary>
              {envelope.events.filter(isDraftChange).map(row)}
            </details>
          ) : null}
        </div>
      )}
    </Card>
  );
}
