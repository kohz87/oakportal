import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ButtonLink, PageHead, StatusPill } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ScoreWorkingSlot } from "@/components/score/ScoreWorkingSlot";
import { requireCtx } from "@/lib/auth/require-ctx";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { formatRelativeDate } from "@/lib/time/format";
import { formatExpiryDate } from "@/app/(staff)/documents/forms/_lib/format-expiry-date";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { getEnvelopeClosure } from "@/server/esigning/get-envelope-closure";
import { envelopeListBackHref } from "../_lib/envelope-list-back-href";
import { ClosedNotice } from "./_components/ClosedNotice";
import { CopyAsDraftButton } from "./_components/CopyAsDraftButton";
import { firstParam } from "@/lib/url/first-param";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { LIVE_STATUSES } from "@/server/esigning/live-statuses";
import { listEnvelopeFilings } from "@/server/sharepoint/filing/list-envelope-filings";
import { loadSharePointConnector } from "@/server/sharepoint/load-sharepoint-connector";
import { AuditTrailCard } from "./_components/AuditTrailCard";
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
import { draftSendBlock } from "./_lib/draft-send-block";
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
  const live = LIVE_STATUSES.includes(envelope.status);
  // Back to the list as it was left, at this envelope's row; any address but our list falls back to the plain list.
  const backHref = query.back ? envelopeListBackHref(query.back) + "#row-" + envelope.id : "/documents/esigning";
  const [closure, canCreate] = await Promise.all([getEnvelopeClosure(ctx, { envelopeId: envelope.id }), hasPermission(ctx, "esigning", "create")]);
  const firstWaiting = envelope.recipients.find(
    (recipient) => recipient.type === "SIGNER" && recipient.status !== "SIGNED" && recipient.status !== "DECLINED",
  );
  const signedPdf = envelope.artifacts.find((a) => a.kind === "SIGNED_DOCUMENT" || a.kind === "DOCUMENT_WITH_CERTIFICATE" || a.kind === "PACKAGE_DOCUMENTS" || a.kind === "PACKAGE_DOCUMENTS_WITH_CERTIFICATE");
  const certificate = envelope.artifacts.find((a) => a.kind === "CERTIFICATE");
  const artifactHref = (id: string) => "/documents/esigning/" + envelope.id + "/artifacts/" + id + "/file";
  const subtitle = [
    envelope.companyName ?? "Ad hoc, no company",
    signingOrderLabel(envelope.signingOrder) + " signing",
    envelope.sentAt ? "sent " + formatRelativeDate(envelope.sentAt) : null,
    envelope.expiresAt ? "expires " + formatExpiryDate(envelope.expiresAt) : null,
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
                <ButtonLink href={"/documents/esigning/new?envelope=" + envelope.id} icon="pen">
                  Continue editing
                </ButtonLink>
                <SendEnvelopeButton envelopeId={envelope.id} blockedReason={draftSendBlock(envelope)} />
                <DiscardDraftForm envelopeId={envelope.id} />
              </>
            ) : null}
            {live ? <SendReminderButton envelopeId={envelope.id} /> : null}
            {live && firstWaiting ? (
              <CopyLinkButton envelopeId={envelope.id} recipientId={firstWaiting.id} label="Copy signer link" size="md" />
            ) : null}
            {live ? <VoidEnvelopeForm envelopeId={envelope.id} /> : null}
            {closure && canCreate ? (
              // A closed envelope is closed for good (its links no longer work), so the way on is a copy to review and send.
              <CopyAsDraftButton envelopeId={envelope.id} />
            ) : null}
            {envelope.status === "COMPLETED" && signedPdf ? (
              <ButtonLink href={artifactHref(signedPdf.id)} prefetch={false} variant="primary">
                Download signed PDF
              </ButtonLink>
            ) : null}
            {envelope.status === "COMPLETED" && certificate ? (
              <ButtonLink href={artifactHref(certificate.id)} prefetch={false}>
                Open certificate
              </ButtonLink>
            ) : null}
            <EnvelopeMoreMenu
              envelopeId={envelope.id}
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
      />
      <div className="row">
        <div className="grow esg-col esg-col-top">
          <div id="signers" className="esg-col">
            <SignersCard envelope={envelope} />
          </div>
          <DeliveryRulesCard envelope={envelope} filings={filings} sharePointOn={sharePoint !== null} />
        </div>
        <aside className="side-col">
          {envelope.deliveryMethod === "SHARE_LINK" && live ? <SigningLinksCard envelope={envelope} /> : null}
          <SignerPreviewCard envelope={envelope} firmName={firm.name || "Your firm"} />
          <AuditTrailCard envelope={envelope} />
        </aside>
      </div>
    </>
  );
}
