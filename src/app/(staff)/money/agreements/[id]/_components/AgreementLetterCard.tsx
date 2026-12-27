import Link from "next/link";
import { generatedDocumentHref } from "@/lib/links/generated-document-href";
import { Card, Pill } from "@/components/ui";
import type { LoadedAgreementView } from "@/server/agreements/load-agreement";
import { draftStamp } from "../_lib/draft-stamp";
import { GenerateLetterButton } from "./GenerateLetterButton";

// The engagement letter: the generated document behind the agreement. A draft letter can be rendered again. It names the scopes of work with a line to sign that nobody would be given.
export function AgreementLetterCard({ view }: { view: LoadedAgreementView }) {
  const isDraft = view.status === "DRAFT";
  // Said before it goes for signing; signed or cancelled, there is nothing left to do.
  const lined = isDraft ? [...new Set(view.items.filter((item) => item.hasSignLine).map((item) => item.variantName))] : [];
  return (
    <Card title="Engagement letter" subtitle={view.documentTitle}>
      <div className="money-row">
        <Pill tone={view.letterReady ? "green" : "grey"}>{view.letterReady ? "Rendered" : "Not rendered"}</Pill>
        <Pill tone={view.documentStatus === "FINALIZED" ? "green" : "amber"}>
          {view.documentStatus === "FINALIZED" ? "Final" : "Draft"}
        </Pill>
        {/* Before it is rendered there is nothing to open. */}
        {view.letterReady || view.letterHasText ? <Link href={generatedDocumentHref(view.generatedDocumentId)}>Open the letter</Link> : null}
      </div>
      {lined.length > 0 ? (
        <p className="form-warn" role="note">
          {"The scope of work of " + lined.join(", ") + " has a line to sign or fill in, and it gets no signature field by itself. Put one there in e-signing. Or take the line out in Setup › Templates › Sections, then take the service off this agreement and add it again."}
        </p>
      ) : null}
      {isDraft ? (
        <div className="money-after">
          <GenerateLetterButton agreementId={view.id} label={view.letterReady ? "Render letter again" : "Render letter"} stamp={draftStamp(view)} />
        </div>
      ) : null}
    </Card>
  );
}
