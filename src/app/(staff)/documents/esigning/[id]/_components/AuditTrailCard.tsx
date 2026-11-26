import { Card, EmptyState, ListRow } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import type { EnvelopeView } from "../_lib/envelope-types";
import { eventLabel } from "../_lib/envelope-event-label";

// Every change to the envelope, oldest first, with the signer it concerns.
export function AuditTrailCard({ envelope }: { envelope: EnvelopeView }) {
  const names = new Map(envelope.recipients.map((recipient) => [recipient.id, recipient.name]));
  return (
    <Card title="Audit trail" subtitle="Kept with the completion certificate">
      {envelope.events.length === 0 ? (
        <EmptyState title="Nothing yet" />
      ) : (
        <div className="list">
          {envelope.events.map((event, index) => (
            <ListRow
              key={index}
              title={eventLabel(event.action)}
              subtitle={
                formatDateTime(event.createdAt) +
                (event.recipientId && names.get(event.recipientId) ? " · " + names.get(event.recipientId) : "")
              }
            />
          ))}
        </div>
      )}
    </Card>
  );
}
