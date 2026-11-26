import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, ButtonLink, Card, EmptyState, KeyValue, PageHead, StatusPill } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { listDocumentEnvelopes } from "@/server/generation/list-document-envelopes";
import { AddCommentForm } from "./_components/AddCommentForm";
import { ArchiveToggleForm } from "./_components/ArchiveToggleForm";
import { DocumentEnvelopesCard } from "./_components/DocumentEnvelopesCard";
import { RenameForm } from "./_components/RenameForm";
import { CommentList } from "./_components/CommentList";
import { FinaliseForm } from "./_components/FinaliseForm";
import { GeneratedPdfPreview } from "./_components/GeneratedPdfPreview";
import { UnlockForm } from "./_components/UnlockForm";
import { documentDetailPairs } from "./_lib/document-detail-pairs";

export const metadata: Metadata = { title: "Generated document · Oakportal" };

// One generated document: preview, comments, finalise and unlock, download, and send for e-signing.
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  let view;
  try {
    view = await getGeneratedDocument(ctx, { documentId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const { document: doc, comments } = view;
  const envelopes = await listDocumentEnvelopes(ctx, { documentId: id }).catch((err: unknown) => {
    if (err instanceof PermissionError) return null;
    throw err;
  });
  const isDraft = doc.status === "DRAFT";
  const isFinal = doc.status === "FINALIZED";
  const commentCount = comments.filter((comment) => comment.status === "OPEN").length;
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/documents/generated">Document generation</Link>}
        title={doc.title}
        subtitle={doc.templateName ? "From template " + doc.templateName : undefined}
        actions={
          <>
            <StatusPill status={doc.status} />
            {isDraft ? (
              <ButtonLink href={"/documents/generated/" + doc.id + "/edit"} icon="pen">
                Edit content
              </ButtonLink>
            ) : null}
            {isDraft ? <FinaliseForm documentId={doc.id} /> : null}
            {isFinal ? (
              <ButtonLink href={"/documents/esigning/new?generated=" + doc.id} icon="pen">
                Send for e-signing
              </ButtonLink>
            ) : (
              <Button icon="pen" disabled>
                Send for e-signing
              </Button>
            )}
            {doc.hasPdf ? (
              <a className={buttonClasses({})} href={"/documents/generated/" + doc.id + "/file"} download>
                Download PDF
              </a>
            ) : null}
          </>
        }
      />
      <div className="row">
        <section className="grow">
          <Card
            title="Document"
            subtitle={doc.hasPdf ? (isFinal ? "Final PDF, locked" : "Draft PDF") : "Not rendered yet"}
          >
            {doc.hasPdf ? (
              <GeneratedPdfPreview src={"/documents/generated/" + doc.id + "/file"} />
            ) : (
              <EmptyState title="No PDF yet" description="Generate this document from Generate documents." />
            )}
          </Card>
          <Card title="Comments" subtitle={commentCount === 1 ? "1 open comment" : commentCount + " open comments"}>
            <CommentList documentId={doc.id} comments={comments} />
            <AddCommentForm documentId={doc.id} />
          </Card>
        </section>
        <aside className="side-col">
          <Card title="Details">
            <KeyValue pairs={documentDetailPairs(doc)} />
          </Card>
          <Card title="Name and archive" subtitle={doc.status === "ARCHIVED" ? "Archived documents are hidden from the default list." : undefined}>
            <RenameForm documentId={doc.id} title={doc.title} />
            <ArchiveToggleForm documentId={doc.id} archived={doc.status === "ARCHIVED"} />
          </Card>
          {isFinal ? (
            <Card title="Unlock to edit" subtitle="Puts the document back to draft. The reason is kept in the audit log.">
              <UnlockForm documentId={doc.id} />
            </Card>
          ) : null}
          <DocumentEnvelopesCard envelopes={envelopes} />
        </aside>
      </div>
    </>
  );
}

