import { Card, EmptyState, ListRow } from "@/components/ui";
import type { EnvelopeView } from "../_lib/envelope-types";
import { signingLinksEmptyText } from "../_lib/signing-links-empty-text";
import { CopyLinkButton } from "./CopyLinkButton";

// One Copy button per signer with a live link. Links are fetched only when copied.
export function SigningLinksCard({ envelope }: { envelope: EnvelopeView }) {
  const signers = envelope.recipients.filter((recipient) => recipient.type === "SIGNER" && recipient.linkAvailable);
  return (
    <Card title="Signing links" subtitle="Copy each link into WhatsApp, Teams, SMS or any chat">
      {signers.length === 0 ? (
        <EmptyState {...signingLinksEmptyText(envelope.recipients)} />
      ) : (
        <div className="list">
          {signers.map((recipient) => (
            <ListRow
              key={recipient.id}
              title={recipient.name}
              subtitle={recipient.role ?? "Signer"}
              right={<CopyLinkButton envelopeId={envelope.id} recipientId={recipient.id} />}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
