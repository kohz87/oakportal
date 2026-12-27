import Link from "next/link";
import type { AgreementDocument } from "@/server/generation/agreement/list-agreement-documents";
import { envelopeHref } from "@/lib/links/envelope-href";
import { Card, EmptyState, Pill } from "@/components/ui";
import { statusLabel } from "@/components/ui/statusLabel";
import type { AgreementView } from "@/server/agreements/to-agreement-view";
import type { AgreementEnvelopeView } from "@/server/agreements/load-agreement-envelope";
import { notEmailedIds } from "../../../../documents/esigning/[id]/_lib/not-emailed-ids";
import { signerStatusKey } from "../../../../documents/esigning/[id]/_lib/signer-status-key";
import { draftStamp } from "../_lib/draft-stamp";
import { SendForSigningButton } from "./SendForSigningButton";

// The signing envelope for the letter: who signs and where it stands. A letter made in Generate documents counts as the agreement's, so one that is in an envelope is not asked for again. Sending itself happens in the e-signing wizard.
export function AgreementSigningCard({ view, envelope, documents }: { view: AgreementView; envelope: AgreementEnvelopeView | null; documents: AgreementDocument[] }) {
  if (!envelope) {
    const made = documents.filter(({ isLetter }) => isLetter);
    const hasOwn = view.letterReady || view.letterHasText;
    const only = !hasOwn && made.length === 1 ? made[0]! : null;
    if (only?.envelope) {
      return (
        <Card title="Signing" subtitle={only.title}>
          <div className="money-row money-row-spaced">
            <Pill tone={only.envelope.where === "Signed" ? "green" : only.envelope.where === "Out for signing" ? "blue" : "grey"}>{only.envelope.where}</Pill>
            <Link href={envelopeHref(only.envelope.id)}>Open the envelope</Link>
          </div>
          {view.status === "DRAFT" ? <p className="foot-note">This letter was made in Generate documents. Signing it does not activate the agreement: do that here afterwards.</p> : null}
        </Card>
      );
    }
    const letters = [...(hasOwn ? [{ id: view.generatedDocumentId, title: view.documentTitle, isMade: false, where: "Not sent for signing" }] : []), ...made.map((one) => ({ id: one.id, title: one.title, isMade: true, where: one.envelope?.where ?? "Not sent for signing" }))];
    return (
      <Card title="Signing" subtitle={letters.length > 1 ? "There are " + letters.length + " letters" : "Not sent for signing"}>
        {view.status === "DRAFT" ? (
          <SendForSigningButton agreementId={view.id} stamp={draftStamp(view)} letters={letters} />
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
