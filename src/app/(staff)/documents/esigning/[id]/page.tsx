import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ButtonLink, PageHead, StatusPill } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ScoreWorkingSlot } from "@/components/score/ScoreWorkingSlot";
import { requireCtx } from "@/lib/auth/require-ctx";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { formatRelativeDate } from "@/lib/time/format";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { NotFoundError } from "@/lib/errors";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { hasPermission } from "@/lib/permissions/has-permission";
import { getEnvelopeClosure } from "@/server/esigning/get-envelope-closure";
import { envelopeListBackHref } from "../_lib/envelope-list-back-href";
import { ClosedNotice } from "./_components/ClosedNotice";
import { CopyAsDraftButton } from "./_components/CopyAsDraftButton";
import { firstParam } from "@/lib/url/first-param";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { LIVE_STATUSES } from "@/server/esigning/live-statuses";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { completionState } from "@/server/esigning/completion-state";
import { publicBaseUrl } from "@/server/requests/public-base-url";
import { listEnvelopeFilings } from "@/server/sharepoint/filing/list-envelope-filings";
import { loadSharePointConnector } from "@/server/sharepoint/load-sharepoint-connector";
import { SendWarningsCard } from "../_components/SendWarningsCard";
import { AuditTrailCard } from "./_components/AuditTrailCard";
import { CompletionFilesCard } from "./_components/CompletionFilesCard";
import { FilingFilesCard } from "./_components/FilingFilesCard";
import { WhoGetsWhatCard } from "./_components/WhoGetsWhatCard";
import { DeliveryRulesCard } from "./_components/DeliveryRulesCard";
import { EmailFailedNotice } from "./_components/EmailFailedNotice";
import { EnvelopeMoreMenu } from "./_components/EnvelopeMoreMenu";
import { CopyLinkButton } from "./_components/CopyLinkButton";
import { SendReminderButton } from "./_components/SendReminderButton";
import { DiscardDraftForm } from "./_components/DiscardDraftForm";
import { SendEnvelopeButton } from "./_components/SendEnvelopeButton";
import { SignerPreviewCard } from "./_components/SignerPreviewCard";
import { SignersCard } from "./_components/SignersCard";
import { SigningLinksCard } from "./_components/SigningLinksCard";
import { VoidEnvelopeForm } from "./_components/VoidEnvelopeForm";
import { completionMailLines } from "./_lib/completion-mail-lines";
import { draftSendBlock } from "./_lib/draft-send-block";
import { envelopeLinkView } from "./_lib/envelope-link-view";
import { expirySubtitle } from "./_lib/expiry-subtitle";
import { issuedFiles } from "./_lib/issued-files";
import { notEmailedIds } from "./_lib/not-emailed-ids";
import { issuedMenuItems } from "./_lib/issued-menu-items";
import { signingOrderLabel } from "./_lib/signing-order-label";

export const metadata: Metadata = { title: "Envelope · Oakportal" };

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// One envelope: signers and their status, the signing links, delivery rules, documents, the audit trail and the issued documents.
export default async function Page({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  const failedIds = (firstParam(query.emailFailed) ?? "").split(",");
  const maybeSentIds = (firstParam(query.emailMaybeSent) ?? "").split(",");
  const ctx = await requireCtx();
  let envelope;
  try {
    envelope = await getEnvelope(ctx, { envelopeId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const [firm, filings, sharePoint] = await Promise.all([getWorkspaceFirm(ctx.workspaceId), listEnvelopeFilings(ctx, envelope.id), loadSharePointConnector(ctx)]);
  // A draft can be sent from here, so it carries the same warnings as the wizard's review step.
  const warnings = envelope.status === "DRAFT" ? (await validateEnvelopeForSend(ctx, { envelopeId: envelope.id })).warnings : [];
  const live = LIVE_STATUSES.includes(envelope.status);
  // Completion mails go out whatever the delivery method, so "Who gets what" needs to know too.
  const showsWhoGetsWhat = ["DRAFT", "SENT", "IN_PROGRESS", "COMPLETED"].includes(envelope.status);
  const transport = showsWhoGetsWhat ? await resolveMailTransport(ctx).catch(() => null) : null;
  const { showCard, headerSigner, sendsBy } = envelopeLinkView(envelope, live && envelope.deliveryMethod === "EMAIL" ? (transport?.kind ?? null) : null);
  // Back to the list as it was left, at this envelope's row; any address but our list falls back to the plain list.
  const backHref = query.back ? envelopeListBackHref(query.back) + "#row-" + envelope.id : "/documents/esigning";
  const [closure, canCreate, canUpdate] = await Promise.all([
    getEnvelopeClosure(ctx, { envelopeId: envelope.id }),
    hasPermission(ctx, "esigning", "create"),
    hasPermission(ctx, "esigning", "update"),
  ]);
  const files = issuedFiles(envelope);
  // A header button only when there is one such file; with several, the files card names each.
  const signedFiles = files.filter((file) => file.kind === "SIGNED_DOCUMENT" || file.kind === "DOCUMENT_WITH_CERTIFICATE");
  const certificates = files.filter((file) => file.kind === "CERTIFICATE");
  const signedPdf = signedFiles.length === 1 && envelope.documents.length === 1 ? signedFiles[0] : undefined;
  const certificate = certificates.length === 1 ? certificates[0] : undefined;
  const state = completionState(envelope, new Date());
  const mailLines = completionMailLines(envelope);
  const notEmailed = live ? notEmailedIds(envelope.events) : new Set<string>();
  // Cancel in the wizard returns here.
  const wizardBack = "back=" + encodeURIComponent("/documents/esigning/" + envelope.id);
  const subtitle = [
    envelope.companyName ?? "Ad hoc, no company",
    signingOrderLabel(envelope.signingOrder) + " signing",
    envelope.sentAt ? "sent " + formatRelativeDate(envelope.sentAt) : null,
    expirySubtitle(envelope),
  ]
    .filter((part): part is string => part !== null)
    .join(" · ");
  return (
    <>
      <PageHead
        breadcrumb={<Link href={backHref}>E-signing</Link>}
        title={envelope.displayTitle}
        subtitle={subtitle}
        actions={
          <>
            <StatusPill status={envelope.status} />
            {envelope.status === "DRAFT" ? (
              <>
                <ButtonLink href={"/documents/esigning/new?envelope=" + envelope.id + "&" + wizardBack} icon="pen">
                  Continue editing
                </ButtonLink>
                <SendEnvelopeButton envelopeId={envelope.id} blockedReason={draftSendBlock(envelope)} />
                <DiscardDraftForm envelopeId={envelope.id} />
              </>
            ) : null}
            {live && sendsBy === "EMAIL" ? <SendReminderButton envelopeId={envelope.id} /> : null}
            {headerSigner ? (
              <CopyLinkButton
                key={headerSigner.id + ":" + headerSigner.sessionVersion}
                envelopeId={envelope.id}
                recipientId={headerSigner.id}
                name={headerSigner.name}
                size="md"
              />
            ) : null}
            {live ? <VoidEnvelopeForm envelopeId={envelope.id} /> : null}
            {closure && canCreate ? (
              // A closed envelope is closed for good (nobody can sign it any more), so the way on is a copy to review and send.
              <CopyAsDraftButton envelopeId={envelope.id} />
            ) : null}
            {envelope.status === "COMPLETED" && signedPdf ? (
              <ButtonLink href={signedPdf.href} prefetch={false} variant="primary" title={signedPdf.title} aria-label={signedPdf.fullName}>
                {signedPdf.label}
              </ButtonLink>
            ) : null}
            {envelope.status === "COMPLETED" && certificate ? (
              <ButtonLink href={certificate.href} prefetch={false} title={certificate.title}>
                {certificate.label}
              </ButtonLink>
            ) : null}
            <EnvelopeMoreMenu
              envelopeId={envelope.id}
              deliveryMethod={sendsBy}
              items={issuedMenuItems(envelope)}
              signers={
                live
                  ? envelope.recipients
                      .filter((recipient) => recipient.type === "SIGNER" && recipient.status !== "SIGNED" && recipient.status !== "DECLINED")
                      .map((recipient) => ({
                        id: recipient.id,
                        name: recipient.name,
                        email: recipient.email,
                        canRemind: recipient.status === "NOTIFIED" || recipient.status === "VIEWED",
                        locked: recipient.accessCodeLocked,
                        remindAfter: recipient.nextReminderAt ? formatDateTimeSgt(recipient.nextReminderAt) : null,
                      }))
                  : []
              }
            />
            {envelope.status === "DECLINED" ? (
              <HandToScoreSlot kind="DECLINED_ENVELOPE" resource="esigning" resourceId={envelope.id} />
            ) : null}
          </>
        }
      />
      {closure ? <ClosedNotice closure={closure} /> : null}
      <ScoreWorkingSlot resource="esigning" resourceId={envelope.id} />
      <EmailFailedNotice
        names={envelope.recipients.filter((recipient) => failedIds.includes(recipient.id)).map((recipient) => recipient.name)}
        maybeSentNames={envelope.recipients.filter((recipient) => maybeSentIds.includes(recipient.id)).map((recipient) => recipient.name)}
        notEmailedNames={envelope.recipients
          .filter((recipient) => notEmailed.has(recipient.id) && (recipient.status === "NOTIFIED" || recipient.status === "VIEWED"))
          .map((recipient) => recipient.name)}
      />
      <SendWarningsCard warnings={warnings} />
      <div className="row">
        <div className="grow esg-col esg-col-top">
          {state || mailLines.length > 0 ? (
            <CompletionFilesCard envelope={envelope} state={state} files={files} mailLines={mailLines} canRetry={canUpdate} />
          ) : null}
          <div id="signers" className="esg-col">
            <SignersCard envelope={envelope} />
          </div>
          <DeliveryRulesCard envelope={envelope} filings={filings} sharePointOn={sharePoint !== null} />
          {showsWhoGetsWhat ? <WhoGetsWhatCard envelope={envelope} linksOn={publicBaseUrl() !== undefined} mailOff={transport?.kind === "outbox"} /> : null}
          {envelope.status === "COMPLETED" && filings.length > 0 ? (
            <FilingFilesCard filings={filings} documents={envelope.documents} companyName={envelope.companyName} canUpdate={canUpdate} />
          ) : null}
        </div>
        <aside className="side-col">
          {showCard ? <SigningLinksCard envelope={envelope} deliveryMethod={sendsBy} /> : null}
          <SignerPreviewCard envelope={envelope} firmName={firm.name || "Your firm"} />
          <AuditTrailCard envelope={envelope} />
        </aside>
      </div>
    </>
  );
}
