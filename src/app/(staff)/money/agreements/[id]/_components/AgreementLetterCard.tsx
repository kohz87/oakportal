import Link from "next/link";
import { generatedDocumentHref } from "@/lib/links/generated-document-href";
import { Card, Pill } from "@/components/ui";
import type { AgreementView } from "@/server/agreements/to-agreement-view";
import { GenerateLetterButton } from "./GenerateLetterButton";

// The engagement letter: the generated document behind the agreement. A draft letter can be rendered again.
export function AgreementLetterCard({ view }: { view: AgreementView }) {
  const isDraft = view.status === "DRAFT";
  return (
    <Card title="Engagement letter" subtitle={view.documentTitle}>
      <div className="money-row">
        <Pill tone={view.letterReady ? "green" : "grey"}>{view.letterReady ? "Rendered" : "Not rendered"}</Pill>
        <Pill tone={view.documentStatus === "FINALIZED" ? "green" : "amber"}>
          {view.documentStatus === "FINALIZED" ? "Final" : "Draft"}
        </Pill>
        <Link href={generatedDocumentHref(view.generatedDocumentId)}>Open the letter</Link>
      </div>
      {isDraft ? (
        <div className="money-after">
          <GenerateLetterButton agreementId={view.id} label={view.letterReady ? "Render letter again" : "Render letter"} />
        </div>
      ) : null}
    </Card>
  );
}
