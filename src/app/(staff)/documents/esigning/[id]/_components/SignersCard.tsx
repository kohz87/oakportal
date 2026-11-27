import { Card, EmptyState, ListRow } from "@/components/ui";
import type { EnvelopeView } from "../_lib/envelope-types";
import { SignerRow } from "./SignerRow";

// The signers in signing order, then the people copied on completion.
export function SignersCard({ envelope }: { envelope: EnvelopeView }) {
  const signers = envelope.recipients.filter((recipient) => recipient.type === "SIGNER");
  const copies = envelope.recipients.filter((recipient) => recipient.type === "CC");
  return (
    <Card className="esg-signers" title="Signers" subtitle={envelope.signingOrder === "PARALLEL" ? "Everyone at once" : envelope.signingOrder === "SEQUENTIAL" ? "One by one" : "In groups"}>
      {envelope.voidedAt ? <ListRow title="Voided" subtitle={envelope.voidReason ?? ""} /> : null}
      {signers.length === 0 ? (
        <EmptyState title="No signers yet" description="Add signers in the envelope wizard before sending." />
      ) : (
        signers.map((recipient) => <SignerRow key={recipient.id} envelope={envelope} recipient={recipient} />)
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
