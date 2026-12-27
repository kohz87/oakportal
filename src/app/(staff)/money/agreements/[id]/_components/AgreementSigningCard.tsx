import Link from "next/link";
import type { AgreementDocument } from "@/server/generation/agreement/list-agreement-documents";
import { onlyLetter } from "@/lib/agreements/only-letter";
import { envelopeHref } from "@/lib/links/envelope-href";
import { Card, EmptyState, Pill } from "@/components/ui";
import { dateText } from "@/lib/labels/date-text";
import { statusLabel } from "@/components/ui/statusLabel";
import type { AgreementView } from "@/server/agreements/to-agreement-view";
import type { AgreementEnvelopeView } from "@/server/agreements/load-agreement-envelope";
import { notEmailedIds } from "../../../../documents/esigning/[id]/_lib/not-emailed-ids";
import { signerStatusKey } from "../../../../documents/esigning/[id]/_lib/signer-status-key";
import { draftStamp } from "../_lib/draft-stamp";
import { SendForSigningButton } from "./SendForSigningButton";

const NO_SIGNERS = "This envelope has no signers yet. Prepare it again to add them: nothing is made twice.";

// The signing envelope for the letter: who signs and where it stands. A letter made in Generate documents from the same template counts as the agreement's, so one that is in an envelope is not asked for again; any other document made for it is offered, and asked about once it is in an envelope. Sending itself happens in the e-signing wizard.
export function AgreementSigningCard({ view, envelope, documents }: { view: AgreementView; envelope: AgreementEnvelopeView | null; documents: AgreementDocument[] }) {
  if (!envelope) {
    const hasOwn = view.letterReady || view.letterHasText;
    const goes = onlyLetter(view, documents);
    const only = documents.find(({ id }) => id === goes);
    if (only?.envelope) {
      return (
        <Card title="Signing" subtitle={only.title}>
          <div className="money-row money-row-spaced">
            <Pill tone={only.envelope.where === "Signed" ? "green" : only.envelope.where === "Out for signing" ? "blue" : "grey"}>{only.envelope.where}</Pill>
            <Link href={envelopeHref(only.envelope.id)}>Open the envelope</Link>
          </div>
          {view.status === "DRAFT" ? <p className="foot-note">This letter was made in Generate documents. Signing it does not activate the agreement: do that here afterwards.</p> : null}
          {view.status === "DRAFT" && only.envelope.lacksSigners ? <SendForSigningButton agreementId={view.id} stamp={draftStamp(view)} ask={null} about={NO_SIGNERS} /> : null}
        </Card>
      );
    }
    const note = (where: string, madeAt: string, stands = "Not sent for signing") => where + " · " + dateText(madeAt) + " · " + stands;
    const ask =
      goes !== null
        ? null
        : {
            question: hasOwn ? "Which document is to be signed?" : "Use one of these, or make the agreement's letter?",
            letters: [
              ...(hasOwn ? [{ id: view.generatedDocumentId, title: view.documentTitle, note: note("Made here", view.documentMadeAt) }] : []),
              ...documents.map((one) => ({ id: one.id, title: one.title, note: note("Made in Generate documents", one.madeAt, one.envelope?.where) })),
              ...(hasOwn ? [] : [{ id: view.generatedDocumentId, title: "Make the agreement's letter", note: "A new one, from the agreement as it is now" }]),
            ],
          };
    return (
      <Card title="Signing" subtitle={ask ? "Choose what is to be signed" : "Not sent for signing"}>
        {view.status === "DRAFT" ? (
          <SendForSigningButton agreementId={view.id} stamp={draftStamp(view)} ask={ask} about={"Creates a signing envelope with the letter " + (only ? "made in Generate documents " : "") + "and the signers. Nothing is sent to them yet."} />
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
      {envelope.repair ? <SendForSigningButton agreementId={view.id} stamp={draftStamp(view)} ask={null} about={envelope.repair === "signers" ? NO_SIGNERS : "Signing this envelope would not activate the agreement yet. Prepare it again: nothing is made twice."} /> : null}
    </Card>
  );
}
