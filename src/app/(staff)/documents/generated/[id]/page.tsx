import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button, ButtonLink, Card, EmptyState, KeyValue, PageHead, StatusPill } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { formatRelativeDateTime } from "@/lib/time/format";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { draftWorkflowHref } from "@/lib/links/draft-workflow-href";
import { findLetterAgreement } from "@/server/agreements/find-letter-agreement";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { getDocumentFiling } from "@/server/sharepoint/filing/get-document-filing";
import { listDocumentEnvelopes } from "@/server/generation/list-document-envelopes";
import { loadDeleteBlockers } from "@/server/generation/load-delete-blockers";
import { hasPermission } from "@/lib/permissions/has-permission";
import { wizardResumeHref } from "../../esigning/new/_lib/wizard-resume-href";
import { LetterNotMade } from "../../_lib/LetterNotMade";
import { AddCommentForm } from "./_components/AddCommentForm";
import { ArchiveToggleForm } from "./_components/ArchiveToggleForm";
import { DocumentEnvelopesCard } from "./_components/DocumentEnvelopesCard";
import { GeneratedMoreMenu } from "./_components/GeneratedMoreMenu";
import { CommentList } from "./_components/CommentList";
import { FinaliseForm } from "./_components/FinaliseForm";
import { GeneratedPdfPreview } from "./_components/GeneratedPdfPreview";
import { UnlockButton } from "./_components/UnlockButton";
import { documentDetailPairs } from "./_lib/document-detail-pairs";
import { sharePointFilingValue } from "./_lib/sharepoint-filing-value";
import { noPdfText } from "./_lib/no-pdf-text";

export const metadata: Metadata = { title: "Generated document · Oakportal" };

// A draft opens at the last step of Generate documents instead (DraftWorkflow); its comments (?comments=1) are here, and so is a draft for somebody who may only read.
// One generated document: preview, comments, edit, finalise and unlock, download, send for e-signing and delete. Each status has one main
// button: Edit for a draft, Send for e-signing once finalised (Continue draft when it is in an envelope that is not sent yet), Download signed PDF once signed (sending again is in the "…" menu), Unarchive once archived.
export default async function Page(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await props.params;
  const showComments = (await props.searchParams).comments === "1";
  const ctx = await requireCtx();
  let view;
  try {
    view = await getGeneratedDocument(ctx, { documentId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const { document: doc, comments } = view;
  if (doc.status === "DRAFT" && !showComments && (await hasPermission(ctx, "generation", "update"))) redirect(draftWorkflowHref(id));
  const envelopes = await listDocumentEnvelopes(ctx, { documentId: id }).catch((err: unknown) => {
    if (err instanceof PermissionError) return null;
    throw err;
  });
  const filing = await getDocumentFiling(ctx, id);
  const canDelete = await hasPermission(ctx, "generation", "delete");
  const deleteBlocker = canDelete ? ((await loadDeleteBlockers(ctx, [id])).get(id) ?? null) : null;
  const isDraft = doc.status === "DRAFT";
  const isFinal = doc.status === "FINALIZED";
  const isArchived = doc.status === "ARCHIVED";
  const letterOf = isDraft && !doc.hasPdf && !doc.wordFile ? await findLetterAgreement(ctx, id) : null;
  const isSigned = isFinal && doc.signedPdf;
  const sendHref = "/documents/esigning/new?generated=" + doc.id + "&back=" + encodeURIComponent("/documents/generated/" + doc.id);
  // What the wizard needs to open: as in the list of envelopes.
  const mayContinue = async () => (await Promise.all([hasPermission(ctx, "esigning", "update"), hasPermission(ctx, "vault", "read")])).every(Boolean);
  const unsent = isFinal ? envelopes?.find((envelope) => envelope.status === "DRAFT") : undefined;
  const draftEnvelope = unsent && (await mayContinue()) ? { id: unsent.id, href: wizardResumeHref(unsent.id, "/documents/generated/" + doc.id) } : null;
  const outForSigning = envelopes?.find((envelope) => envelope.status === "SENT" || envelope.status === "IN_PROGRESS") ?? null;
  const finalizedNote = doc.finalizedAt
    ? "Finalised " + formatRelativeDateTime(doc.finalizedAt) + (doc.finalizedByName ? " by " + doc.finalizedByName : "")
    : null;
  const commentCount = comments.filter((comment) => comment.status === "OPEN").length;
  return (
    <>
      <PageHead
        back="/documents/generated"
        breadcrumb={<Link href="/documents/generated">Document generation</Link>}
        title={doc.title}
        subtitle={doc.templateName ? "From template " + doc.templateName : undefined}
        actions={
          <>
            <StatusPill status={doc.status} />
            {isDraft ? (
              <ButtonLink href={draftWorkflowHref(doc.id)} variant="primary" icon="pen">
                Edit
              </ButtonLink>
            ) : null}
            {isDraft ? <FinaliseForm documentId={doc.id} primary={false} /> : null}
            {isSigned ? (
              <a className={buttonClasses({ variant: "primary" })} href={"/documents/generated/" + doc.id + "/file"} download>
                Download signed PDF
              </a>
            ) : isFinal && !draftEnvelope ? (
              <ButtonLink href={sendHref} variant="primary" icon="pen">
                Send for e-signing
              </ButtonLink>
            ) : null}
            {draftEnvelope ? (
              <ButtonLink href={draftEnvelope.href} variant={isSigned ? undefined : "primary"} icon="pen">
                Continue draft
              </ButtonLink>
            ) : null}
            {draftEnvelope && !isSigned ? <ButtonLink href={sendHref}>Start another envelope</ButtonLink> : null}
            {isFinal ? <UnlockButton documentId={doc.id} outForSigning={outForSigning} /> : null}
            {isDraft ? (
              <Button icon="pen" reason="Finalise it first">
                Send for e-signing
              </Button>
            ) : null}
            {isArchived ? <ArchiveToggleForm documentId={doc.id} archived primary /> : null}
            {doc.hasPdf && !isSigned ? (
              <a className={buttonClasses({})} href={"/documents/generated/" + doc.id + "/file"} download>
                Download PDF
              </a>
            ) : null}
            <a className={buttonClasses({})} href={"/documents/generated/" + doc.id + "/docx"} download>
              {doc.wordFile ? "Download Word file" : "Download DOCX"}
            </a>
            <ButtonLink href={"/documents/generated/" + doc.id + "/history"}>History</ButtonLink>
            <GeneratedMoreMenu
              documentId={doc.id}
              title={doc.title}
              archived={isArchived}
              finalizedNote={finalizedNote}
              sendAgainHref={isSigned ? sendHref : null}
              vaultDocumentId={doc.vaultDocumentId}
              canDelete={canDelete}
              deleteBlocker={deleteBlocker}
            />
          </>
        }
      />
      {isArchived ? <p className="gen-caption">Archived. Unarchive it to edit or send it.</p> : null}
      {draftEnvelope && !isSigned ? <p className="gen-caption">It is in an envelope that is not sent yet: Continue draft opens that one. Start another envelope makes a second one and leaves the draft as it is.</p> : null}
      <div className="row">
        <section className="grow gen-main">
          <section className="card gen-stage">
            <div className="tools">
              <span className="gen-caption">{doc.hasPdf ? (doc.signedPdf ? "Signed PDF" : doc.printedOnDemand ? "Preview printed just now from the text" : isFinal ? "Final PDF, locked" : "Draft PDF") : "No PDF yet"}</span>
              <ButtonLink href={showComments ? "/documents/generated/" + doc.id : "/documents/generated/" + doc.id + "?comments=1#comments"} size="sm">
                Comments{commentCount > 0 ? " (" + commentCount + ")" : ""}
              </ButtonLink>
            </div>
            {doc.hasPdf ? (
              <GeneratedPdfPreview src={"/documents/generated/" + doc.id + "/file"} />
            ) : letterOf ? (
              <LetterNotMade agreement={letterOf} />
            ) : (
              <EmptyState title={doc.wordFile ? "PDF not available yet" : "No PDF to show"} description={noPdfText(isDraft, doc.wordFile)} />
            )}
          </section>
        </section>
        <aside className="side-col">
          {showComments ? (
            <Card id="comments" title="Comments" subtitle={commentCount === 1 ? "1 open comment" : commentCount + " open comments"}>
              <CommentList documentId={doc.id} comments={comments} />
              <AddCommentForm documentId={doc.id} />
            </Card>
          ) : null}
          <Card title="Details">
            <KeyValue pairs={documentDetailPairs(doc, doc.signedAt, filing ? sharePointFilingValue(filing) : null)} />
          </Card>
          <DocumentEnvelopesCard envelopes={envelopes} draft={draftEnvelope} />
        </aside>
      </div>
    </>
  );
}

