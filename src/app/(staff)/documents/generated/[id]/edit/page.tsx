import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, EmptyState, PageHead, StatusPill } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { DocumentEditor } from "../_components/DocumentEditor";
import { ReadOnlyNotice } from "../_components/ReadOnlyNotice";
import { WordDocumentEditorLoader } from "../_components/WordDocumentEditorLoader";

export const metadata: Metadata = { title: "Edit document · Oakportal" };

// Edit a draft generated document: a Word document in the Word editor, anything else in the text editor. Other statuses are read-only and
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
  return (
    <>
      <PageHead
        back={"/documents/generated/" + doc.id}
        breadcrumb={<Link href={"/documents/generated/" + doc.id}>{doc.title}</Link>}
        title="Edit document"
        subtitle={doc.title}
        actions={
          <>
            <StatusPill status={doc.status} />
            <ButtonLink href={"/documents/generated/" + doc.id + "/history"}>History</ButtonLink>
          </>
        }
      />
      {isDraft && doc.isWord ? (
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
        <DocumentEditor documentId={doc.id} revision={doc.revision} initialHtml={doc.html} />
      ) : (
        <ReadOnlyNotice documentId={doc.id} status={doc.status} signed={doc.signed} />
      )}
    </>
  );
}
