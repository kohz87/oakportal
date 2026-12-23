import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, EmptyState, PageHead, StatusPill } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { loadLiveEditor } from "@/server/generation/live/load-live-editor";
import { DocumentEditor } from "../_components/DocumentEditor";
import { ReadOnlyNotice } from "../_components/ReadOnlyNotice";
import { WordDocumentEditorLoader } from "../_components/WordDocumentEditorLoader";
import { LiveEditor } from "./_components/LiveEditor";

export const metadata: Metadata = { title: "Edit document · Oakportal" };

// Edit a draft generated document: one with live fields beside its questions and sections, a Word document in the Word editor, an older one in
// the text editor. Other statuses are read-only and
// say how to get back to a draft.
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  let doc;
  try {
    doc = await getEditableDocument(ctx, { documentId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const isDraft = doc.status === "DRAFT";
  const { live } = doc;
  const beside = isDraft && live ? await loadLiveEditor(ctx, { documentId: doc.id, companyId: doc.companyId, live }) : null;
  const from = live && doc.templateName ? "Made from " + doc.templateName + (doc.templateVersion ? ", version " + doc.templateVersion : "") + ". No longer linked to it." : null;
  return (
    <>
      <PageHead
        back={"/documents/generated/" + doc.id}
        breadcrumb={live ? <Link href="/documents/generated">Generated documents</Link> : <Link href={"/documents/generated/" + doc.id}>{doc.title}</Link>}
        title={live ? doc.title : "Edit document"}
        subtitle={live ? from : doc.title}
        actions={
          <>
            <StatusPill status={doc.status} />
            <ButtonLink href={"/documents/generated/" + doc.id + "/history"}>History</ButtonLink>
          </>
        }
      />
      {live && beside ? (
        <LiveEditor documentId={doc.id} revision={doc.revision} live={live} userId={ctx.userId} {...beside} />
      ) : isDraft && doc.isWord ? (
        <>
          <div className="tools">
            <span className="gen-caption">This is a Word file. Saving changes it and makes the PDF again.</span>
            <a className={buttonClasses({ size: "sm" })} href={"/documents/generated/" + doc.id + "/docx"} download>
              Download Word file
            </a>
          </div>
          <WordDocumentEditorLoader documentId={doc.id} revision={doc.revision} title={doc.title} />
        </>
      ) : isDraft && isBlankHtml(doc.html) ? (
        <EmptyState
          title="Nothing to edit yet"
          description="This draft has no text. It was not generated, or its template had no text. Generate it again from Generate documents."
        />
      ) : isDraft ? (
        <DocumentEditor documentId={doc.id} revision={doc.revision} initialHtml={doc.html} letter={doc.letter} margins={doc.margins} follows={doc.follows} />
      ) : (
        <ReadOnlyNotice documentId={doc.id} status={doc.status} signed={doc.signed} />
      )}
    </>
  );
}
