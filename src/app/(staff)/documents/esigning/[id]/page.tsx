import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ButtonLink, PageHead, StatusPill } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ScoreWorkingSlot } from "@/components/score/ScoreWorkingSlot";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDate } from "@/lib/time/format";
import { NotFoundError } from "@/lib/errors";
import { firstParam } from "@/lib/url/first-param";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { LIVE_STATUSES } from "@/server/esigning/live-statuses";
import { AuditTrailCard } from "./_components/AuditTrailCard";
import { DeliveryRulesCard } from "./_components/DeliveryRulesCard";
import { DocumentsCard } from "./_components/DocumentsCard";
import { EmailFailedNotice } from "./_components/EmailFailedNotice";
import { IssuedArtifactsCard } from "./_components/IssuedArtifactsCard";
import { SendEnvelopeButton } from "./_components/SendEnvelopeButton";
import { SignerPreviewCard } from "./_components/SignerPreviewCard";
import { SignersCard } from "./_components/SignersCard";
import { SigningLinksCard } from "./_components/SigningLinksCard";
import { VoidEnvelopeForm } from "./_components/VoidEnvelopeForm";
import { signingOrderLabel } from "./_lib/signing-order-label";

export const metadata: Metadata = { title: "Envelope · Oakportal" };

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// One envelope: signers and their status, the signing links, delivery rules, documents, the audit trail and the issued documents.
export default async function Page({ params, searchParams }: PageProps) {
  const { id } = await params;
  const failedIds = (firstParam((await searchParams).emailFailed) ?? "").split(",");
  const ctx = await requireCtx();
  let envelope;
  try {
    envelope = await getEnvelope(ctx, { envelopeId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const live = LIVE_STATUSES.includes(envelope.status);
  const subtitle = [
    envelope.companyName ?? "Ad hoc, no company",
    signingOrderLabel(envelope.signingOrder) + " signing",
    envelope.sentAt ? "sent " + formatDate(envelope.sentAt) : null,
    envelope.expiresAt ? "expires " + formatDate(envelope.expiresAt) : null,
  ]
    .filter((part): part is string => part !== null)
    .join(" · ");
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/documents/esigning">E-signing</Link>}
        title={envelope.title}
        subtitle={subtitle}
        actions={
          <>
            <StatusPill status={envelope.status} />
            {envelope.recipients.some((recipient) => recipient.type === "SIGNER") ? (
              <ButtonLink href={"/preview/envelope/" + envelope.id} icon="eye">
                Preview as client
              </ButtonLink>
            ) : null}
            {envelope.status === "DRAFT" ? <SendEnvelopeButton envelopeId={envelope.id} /> : null}
            {live ? <VoidEnvelopeForm envelopeId={envelope.id} /> : null}
            {envelope.status === "DECLINED" ? (
              <HandToScoreSlot kind="DECLINED_ENVELOPE" resource="esigning" resourceId={envelope.id} />
            ) : null}
          </>
        }
      />
      <ScoreWorkingSlot resource="esigning" resourceId={envelope.id} />
      <EmailFailedNotice names={envelope.recipients.filter((recipient) => failedIds.includes(recipient.id)).map((recipient) => recipient.name)} />
      <div className="row">
        <div className="grow esg-col esg-col-top">
          <SignersCard envelope={envelope} />
          <DeliveryRulesCard envelope={envelope} />
          <DocumentsCard envelope={envelope} />
        </div>
        <aside className="side-col">
          {envelope.deliveryMethod === "SHARE_LINK" && live ? <SigningLinksCard envelope={envelope} /> : null}
          <SignerPreviewCard envelope={envelope} />
          <AuditTrailCard envelope={envelope} />
          <IssuedArtifactsCard envelope={envelope} />
        </aside>
      </div>
    </>
  );
}
