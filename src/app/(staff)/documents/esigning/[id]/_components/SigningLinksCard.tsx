import { Card, EmptyState } from "@/components/ui";
import type { EnvelopeView } from "../_lib/envelope-types";
import { signingLinkRowState } from "../_lib/signing-link-row-state";
import { SigningLinkRow } from "./SigningLinkRow";

// One row per signer, always, with what is true for each now. Links are fetched only when copied.
export function SigningLinksCard({
  envelope,
  deliveryMethod,
}: {
  envelope: EnvelopeView;
  /** How a link reaches a signer from this install (shown-delivery-method.ts). */
  deliveryMethod: string;
}) {
  const signers = envelope.recipients.filter((recipient) => recipient.type === "SIGNER");
  const subtitle =
    deliveryMethod === "EMAIL"
      ? "Signers get their link by email. Copy one to send it yourself"
      : "Copy each link into WhatsApp, Teams, SMS or any chat";
  return (
    <Card id="signing-links" title="Signing links" subtitle={subtitle}>
      {signers.length === 0 ? (
        <EmptyState title="No signers" description="This envelope has no signers." />
      ) : (
        <div className="list">
          {signers.map((recipient) => (
            <SigningLinkRow
              key={recipient.id}
              envelopeId={envelope.id}
              signer={{ id: recipient.id, name: recipient.name, role: recipient.role, sessionVersion: recipient.sessionVersion }}
              row={signingLinkRowState(recipient, envelope.recipients, envelope.signingOrder)}
              emailsLink={deliveryMethod === "EMAIL" && recipient.email !== null}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
