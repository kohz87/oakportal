import Link from "next/link";
import { envelopeHref } from "@/lib/links/envelope-href";
import { Card, EmptyState, Pill } from "@/components/ui";
import { statusLabel } from "@/components/ui/statusLabel";
import type { AgreementView } from "@/server/agreements/to-agreement-view";
import type { AgreementEnvelopeView } from "@/server/agreements/load-agreement-envelope";
import { notEmailedIds } from "../../../../documents/esigning/[id]/_lib/not-emailed-ids";
import { signerStatusKey } from "../../../../documents/esigning/[id]/_lib/signer-status-key";
import { draftStamp } from "../_lib/draft-stamp";
import { SendForSigningButton } from "./SendForSigningButton";

// The signing envelope for the letter: who signs and where it stands. Sending itself happens in the e-signing wizard.
export function AgreementSigningCard({ view, envelope }: { view: AgreementView; envelope: AgreementEnvelopeView | null }) {
  if (!envelope) {
    return (
      <Card title="Signing" subtitle="Not sent for signing">
        {view.status === "DRAFT" ? (
          <SendForSigningButton agreementId={view.id} stamp={draftStamp(view)} />
        ) : (
          <EmptyState title="No signing record" description="This agreement was not signed through the portal." />
        )}
      </Card>
    );
  }
  const notEmailed = notEmailedIds(envelope.events, true);
  return (
    <Card title="Signing" subtitle={envelope.title}>
      <div className="money-row money-row-spaced">
        <Pill tone={envelope.status === "COMPLETED" ? "green" : envelope.status === "DRAFT" || envelope.status === "EXPIRED" ? "grey" : "blue"}>{statusLabel(envelope.status)}</Pill>
        <Link href={envelopeHref(envelope.id)}>Open the envelope</Link>
      </div>
      <ul className="list">
        {envelope.signers.map((signer) => (
          <li key={signer.id}>
            {signer.name} · {statusLabel(signerStatusKey(signer, envelope, notEmailed)).toLowerCase()}
          </li>
        ))}
      </ul>
    </Card>
  );
}
