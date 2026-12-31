import { EmptyState } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import type { Ctx } from "@/lib/ctx/types";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import type { getEditableDocument } from "@/server/generation/get-editable-document";
import { findLetterAgreement } from "@/server/agreements/find-letter-agreement";
import { loadLiveEditor } from "@/server/generation/live/load-live-editor";
import { loadDocumentPaper } from "@/server/generation/load-document-paper";
import { LetterNotMade } from "../../_lib/LetterNotMade";
import { DocumentEditor } from "../../generated/[id]/_components/DocumentEditor";
import { WordDocumentEditorLoader } from "../../generated/[id]/_components/WordDocumentEditorLoader";
import { LiveEditor } from "../../generated/[id]/edit/_components/LiveEditor";
import { DraftStops } from "./DraftStops";

// The editor a made draft has: one with live fields beside its questions and sections, a Word document in the Word editor, an older one in the text editor. What keeps it from being finalised whatever is
// filled in stands above it, with the way to a place in its text.
export async function DraftBody({ ctx, doc }: { ctx: Ctx; doc: Awaited<ReturnType<typeof getEditableDocument>> }) {
  const stops = <DraftStops stops={doc.stops} isWord={doc.isWord} />;
  if (doc.live) {
    const beside = await loadLiveEditor(ctx, { documentId: doc.id, companyId: doc.companyId, live: doc.live });
    return (
      <>
        {stops}
        <LiveEditor key={doc.id} documentId={doc.id} title={doc.title} companyId={doc.companyId} revision={doc.revision} live={doc.live} mended={doc.mended} dateNotice={doc.dateNotice} stops={doc.stops} userId={ctx.userId} {...beside} />
      </>
    );
  }
  if (doc.isWord) {
    return (
      <>
        {stops}
        <div className="tools">
          <span className="gen-caption">This is a Word file. Saving changes it and makes the PDF again.</span>
          <a className={buttonClasses({ size: "sm" })} href={"/documents/generated/" + doc.id + "/docx"} download>
            Download Word file
          </a>
        </div>
        <WordDocumentEditorLoader key={doc.id} documentId={doc.id} revision={doc.revision} title={doc.title} />
      </>
    );
  }
  if (isBlankHtml(doc.html)) {
    const agreement = await findLetterAgreement(ctx, doc.id);
    if (agreement) return <LetterNotMade agreement={agreement} />;
    return <EmptyState title="Nothing to edit yet" description="This draft has no text. It was not generated, or its template had no text. Generate it again from Generate documents." />;
  }
  return (
    <>
      {stops}
      <DocumentEditor key={doc.id} documentId={doc.id} title={doc.title} revision={doc.revision} initialHtml={doc.html} letter={doc.letter} margins={doc.margins} paper={await loadDocumentPaper(ctx, doc)} plainFont={doc.plainFont} follows={doc.follows} />
    </>
  );
}
