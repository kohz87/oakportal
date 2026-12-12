import { ButtonLink, Card, EmptyState, ListRow } from "@/components/ui";
import type { EnvelopeView } from "../_lib/envelope-types";
import { notEmailedIds } from "../_lib/not-emailed-ids";
import { SignerRow } from "./SignerRow";

// The signers in signing order, then the people copied on completion.
export function SignersCard({ envelope }: { envelope: EnvelopeView }) {
  const signers = envelope.recipients.filter((recipient) => recipient.type === "SIGNER");
  const copies = envelope.recipients.filter((recipient) => recipient.type === "CC");
  const notEmailed = notEmailedIds(envelope.events, true);
  return (
    <Card className="esg-signers" title="Signers">
      {signers.length === 0 ? (
        <>
          <EmptyState title="No signers yet" description="Add signers in the envelope wizard before sending." />
          {envelope.status === "DRAFT" ? (
            <ButtonLink href={"/documents/esigning/new?envelope=" + envelope.id + "&back=" + encodeURIComponent("/documents/esigning/" + envelope.id)} icon="plus">
              Add signers
            </ButtonLink>
          ) : null}
        </>
      ) : (
        signers.map((recipient) => (
          <SignerRow
            key={recipient.id}
            recipient={recipient}
            envelopeStatus={envelope.status}
            linkOnly={envelope.deliveryMethod === "SHARE_LINK" || notEmailed.has(recipient.id)}
          />
        ))
      )}
      {copies.length > 0 ? (
        <div className="list">
          {copies.map((recipient) => (
            <ListRow key={recipient.id} title={recipient.name} subtitle={recipient.email ?? "Copy on completion"} />
          ))}
        </div>
      ) : null}
    </Card>
  );
}
