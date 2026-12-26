import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ButtonLink, PageHead, StatusPill } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { generatedDocumentHref } from "@/lib/links/generated-document-href";
import { hasPermission } from "@/lib/permissions/has-permission";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { loadDeleteBlockers } from "@/server/generation/load-delete-blockers";
import { maySendForSigning } from "@/server/generation/signing/may-send-for-signing";
import { loadDraftWorkflow } from "@/server/generation/workflow/load-draft-workflow";
import { GeneratedMoreMenu } from "../../generated/[id]/_components/GeneratedMoreMenu";
import { DraftBody } from "./DraftBody";
import { DraftWorkflowDesk } from "./DraftWorkflowDesk";

// Generate documents at its last step, for a document that is made: ?document=<id>. Its history, comments and downloads are in the head. An archived or signed one, and one this person
// may not change, has its own page instead.
export async function DraftWorkflow({ ctx, documentId }: { ctx: Ctx; documentId: string }) {
  const [opened, canUpdate] = await Promise.all([
    Promise.all([getEditableDocument(ctx, { documentId }), getGeneratedDocument(ctx, { documentId })]).catch((err: unknown) => {
      if (err instanceof NotFoundError) notFound();
      throw err;
    }),
    hasPermission(ctx, "generation", "update"),
  ]);
  const [doc, { document, comments }] = opened;
  const home = generatedDocumentHref(documentId);
  if (!canUpdate || doc.signed || (doc.status !== "DRAFT" && doc.status !== "FINALIZED")) redirect(home);
  const [workflow, canSend, canDelete] = await Promise.all([loadDraftWorkflow(ctx, documentId), maySendForSigning(ctx), hasPermission(ctx, "generation", "delete")]);
  const deleteBlocker = canDelete ? ((await loadDeleteBlockers(ctx, [documentId])).get(documentId) ?? null) : null;
  const open = comments.filter((comment) => comment.status === "OPEN").length;
  return (
    <>
      <PageHead
        back="/documents/generated"
        breadcrumb={<Link href="/documents/generated">Document generation</Link>}
        title={doc.title}
        subtitle={doc.templateName ? "Made from " + doc.templateName + (doc.templateVersion ? ", version " + doc.templateVersion : "") : undefined}
        actions={
          <>
            <StatusPill status={doc.status} />
            <ButtonLink href={home + "?comments=1#comments"}>Comments{open > 0 ? " (" + open + ")" : ""}</ButtonLink>
            <ButtonLink href={home + "/history"}>History</ButtonLink>
            {document.hasPdf ? (
              <a className={buttonClasses({})} href={home + "/file"} download>
                Download PDF
              </a>
            ) : null}
            <a className={buttonClasses({})} href={home + "/docx"} download>
              {document.wordFile ? "Download Word file" : "Download DOCX"}
            </a>
            <GeneratedMoreMenu documentId={documentId} title={doc.title} archived={false} finalizedNote={null} sendAgainHref={null} detailsHref={home + "?comments=1"} vaultDocumentId={document.vaultDocumentId} canDelete={canDelete} deleteBlocker={deleteBlocker} />
          </>
        }
      />
      <DraftWorkflowDesk key={workflow.batchId ?? documentId} documentId={documentId} canSend={canSend} {...workflow}>
        {doc.status === "DRAFT" ? <DraftBody ctx={ctx} doc={doc} /> : null}
      </DraftWorkflowDesk>
    </>
  );
}
