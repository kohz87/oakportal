import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState, PageHead, StatusPill } from "@/components/ui";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { DocumentEditor } from "../_components/DocumentEditor";
import { ReadOnlyNotice } from "../_components/ReadOnlyNotice";

export const metadata: Metadata = { title: "Edit document · Oakportal" };

// Edit the text of a draft generated document. Anything else is read-only and offers Unlock.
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
        breadcrumb={<Link href={"/documents/generated/" + doc.id}>{doc.title}</Link>}
        title="Edit document"
        subtitle={doc.title}
        actions={<StatusPill status={doc.status} />}
      />
      {isDraft && isBlankHtml(doc.html) ? (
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
