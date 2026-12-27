import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ScoreWorkingSlot } from "@/components/score/ScoreWorkingSlot";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatRelativeDate } from "@/lib/time/format";
import { NotFoundError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { firstParam } from "@/lib/url/first-param";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadUserEmails } from "@/lib/workspace/load-user-emails";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { getEnvelopeClosure } from "@/server/esigning/get-envelope-closure";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { LIVE_STATUSES } from "@/server/esigning/live-statuses";
import { loadNextReminder } from "@/server/esigning/load-next-reminder";
import { loadSelfSign } from "@/server/esigning/load-self-sign";
import { listEnvelopeFilings } from "@/server/sharepoint/filing/list-envelope-filings";
import { loadSharePointConnector } from "@/server/sharepoint/load-sharepoint-connector";
import { ESIGNING_LIST_HREF } from "../new/_lib/esigning-list-href";
import { wizardResumeHref } from "../new/_lib/wizard-resume-href";
import { AuditTrailCard } from "./_components/AuditTrailCard";
import { ClosedNotice } from "./_components/ClosedNotice";
import { CopyAsDraftButton } from "./_components/CopyAsDraftButton";
import { CopyRecipientsCard } from "./_components/CopyRecipientsCard";
import { loadClientsFolderName } from "@/server/sharepoint/load-clients-folder-name";
import { DeliveryRulesCard } from "./_components/DeliveryRulesCard";
import { DistributionCard } from "./_components/DistributionCard";
import { DocumentsCard } from "./_components/DocumentsCard";
import { EmailFailedNotice } from "./_components/EmailFailedNotice";
import { EnvelopeMoreMenu } from "./_components/EnvelopeMoreMenu";
import { ScheduleCard } from "./_components/ScheduleCard";
import { SendReminderButton } from "./_components/SendReminderButton";
import { SignersCard } from "./_components/SignersCard";
import { SignNowNotice } from "./_components/SignNowNotice";
import { SignNowPrompt } from "./_components/SignNowPrompt";
import { SummaryCard } from "./_components/SummaryCard";
import { VoidEnvelopeForm } from "./_components/VoidEnvelopeForm";
import { codeWithoutEmail } from "./_lib/code-without-email";
import { copyRows } from "./_lib/copy-rows";
import { downloadFailureText } from "./_lib/download-failure-text";
import { envelopeBackHref } from "./_lib/envelope-back-href";
import { envelopePreviewHref } from "./_lib/envelope-preview-href";
import { mailProblemIds } from "./_lib/mail-problem-ids";
import { notEmailedIds } from "./_lib/not-emailed-ids";
import { shownDeliveryMethod } from "./_lib/shown-delivery-method";
import { timeRemainingText } from "./_lib/time-remaining-text";
import { unrecordedMailIds } from "./_lib/unrecorded-mail-ids";

// An email is recorded seconds after its envelope is marked sent; until then its absence says nothing.
const MAIL_ON_ITS_WAY_MS = 60_000;

export const metadata: Metadata = { title: "Envelope · Oakportal" };

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// One envelope that has been sent: how far it is, its signers and what can still be done for each, its documents, schedule,
// delivery rules, completion mail and audit trail. A draft has nothing to show here and opens in the wizard.
export default async function Page({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  const ctx = await requireCtx();
  let envelope;
  try {
    envelope = await getEnvelope(ctx, { envelopeId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  // Back to where the person came from: the list as it was left (at this envelope's row) or the company page, else the list.
  const backHref = envelopeBackHref(query.back, envelope.id);
  if (envelope.status === "DRAFT") redirect(wizardResumeHref(envelope.id, query.back ? backHref : ESIGNING_LIST_HREF));
  const live = LIVE_STATUSES.includes(envelope.status);
  const actorIds = envelope.events.flatMap((event) => (event.actorUserId ? [event.actorUserId] : []));
  const [filings, sharePoint, transport, closure, canCreate, canUpdate, staffNames, staffEmails, nextReminderAt] = await Promise.all([
    listEnvelopeFilings(ctx, envelope.id),
    loadSharePointConnector(ctx),
    live ? resolveMailTransport(ctx).catch(() => null) : null,
    getEnvelopeClosure(ctx, { envelopeId: envelope.id }),
    hasPermission(ctx, "esigning", "create"),
    hasPermission(ctx, "esigning", "update"),
    loadUserNames(ctx, actorIds),
    loadUserEmails(ctx, actorIds),
    live ? loadNextReminder(ctx, envelope.id) : null,
  ]);
  const sendsBy = shownDeliveryMethod(envelope.deliveryMethod, live ? (transport?.kind ?? null) : null);
  const signers = envelope.recipients.filter((recipient) => recipient.type === "SIGNER");
  // Mail problems come from the recorded trail, so they survive a reload; only signers still waiting can act on them.
  const problems = mailProblemIds(envelope.events);
  const notEmailed = notEmailedIds(envelope.events);
  const unrecorded = unrecordedMailIds(envelope.events, new Date(Date.now() - MAIL_ON_ITS_WAY_MS));
  const waitingNames = (ids: Set<string>, candidates = signers) =>
    live
      ? candidates.filter((signer) => ids.has(signer.id) && (signer.status === "NOTIFIED" || signer.status === "VIEWED")).map((signer) => signer.name)
      : [];
  const lastReminderAt = envelope.recipients.reduce<Date | null>(
    (latest, { lastReminderAt: at }) => (at && (!latest || at.getTime() > latest.getTime()) ? at : latest),
    null,
  );
  const completed = envelope.status === "COMPLETED";
  // A signed-in person who is a signer, on their turn, may sign from here. The page still opens when this cannot be read.
  const selfSign = live
    ? await loadSelfSign(ctx, { envelopeId: envelope.id }).catch((err: unknown) => {
        logUnexpectedError("Could not check whether this person can sign", err);
        return null;
      })
    : null;
  const stuckOnCode = transport?.kind === "outbox" ? codeWithoutEmail(envelope.recipients, selfSign?.recipientId ?? null) : null;
  // Where the after-send prompt leaves the address: the same page without "sent".
  const kept = new URLSearchParams();
  for (const key of ["back", "emailFailed", "emailMaybeSent"]) {
    const value = firstParam(query[key]);
    if (value) kept.set(key, value);
  }
  const closeHref = "/documents/esigning/" + envelope.id + (kept.size > 0 ? "?" + kept.toString() : "");
  const subtitle = [
    envelope.sentAt ? "Sent " + formatRelativeDate(envelope.sentAt) : null,
    completed && envelope.completedAt ? "completed " + formatRelativeDate(envelope.completedAt) : null,
  ]
    .filter((part): part is string => part !== null)
    .join(" · ");
  return (
    <>
      <PageHead
        back={backHref}
        title={envelope.displayTitle}
        subtitle={subtitle || undefined}
        actions={
          <>
            {live && sendsBy === "EMAIL" ? <SendReminderButton envelopeId={envelope.id} /> : null}
            {live ? <VoidEnvelopeForm envelopeId={envelope.id} /> : null}
            {(closure || completed) && canCreate ? (
              // A closed envelope is closed for good (nobody can sign it any more), so the way on is a copy to review and send.
              <CopyAsDraftButton envelopeId={envelope.id} variant={completed ? "default" : "primary"} />
            ) : null}
            <EnvelopeMoreMenu previewHref={signers.length > 0 ? envelopePreviewHref(envelope.id, query.back ? backHref : null) : null} />
            {envelope.status === "DECLINED" ? (
              <HandToScoreSlot kind="DECLINED_ENVELOPE" resource="esigning" resourceId={envelope.id} />
            ) : null}
          </>
        }
      />
      {selfSign ? <SignNowNotice envelopeId={envelope.id} selfSign={selfSign} /> : null}
      {selfSign && firstParam(query.sent) === "1" ? <SignNowPrompt envelopeId={envelope.id} selfSign={selfSign} closeHref={closeHref} /> : null}
      <SummaryCard
        companyName={envelope.companyName}
        status={envelope.status}
        signed={signers.filter((signer) => signer.status === "SIGNED").length}
        total={signers.length}
        certificateId={envelope.certificateId}
      />
      {closure ? <ClosedNotice closure={closure} /> : null}
      <ScoreWorkingSlot resource="esigning" resourceId={envelope.id} />
      {stuckOnCode ? (
        <p role="alert" className="form-error full">
          {stuckOnCode}
        </p>
      ) : null}
      <EmailFailedNotice
        names={waitingNames(problems.failed)}
        maybeSentNames={waitingNames(problems.maybeSent)}
        // A signer who has opened the link has it, however it reached them.
        notEmailedNames={waitingNames(notEmailed, signers.filter((signer) => !signer.viewedAt))}
        unrecordedNames={waitingNames(unrecorded, signers.filter((signer) => !signer.viewedAt))}
        canSendAgain={canUpdate && sendsBy === "EMAIL"}
      />
      <SignersCard envelope={envelope} sendsBy={sendsBy} canUpdate={canUpdate} />
      <CopyRecipientsCard rows={copyRows(envelope)} copiesOff={envelope.copyCcOnCompletion === false} />
      <div className="row">
        <div className="grow esg-col esg-col-top">
          <DocumentsCard
            envelope={envelope}
            canRetry={canUpdate}
            back={query.back ? backHref : undefined}
            downloadFailure={downloadFailureText(query.download)}
          />
        </div>
        <aside className="side-col">
          {live ? (
            <ScheduleCard
              envelopeId={envelope.id}
              expiresAt={envelope.expiresAt}
              remaining={timeRemainingText(envelope.expiresAt, new Date())}
              lastReminderAt={lastReminderAt}
              nextReminderAt={nextReminderAt}
              every={envelope.reminderFrequencyDays}
              before={envelope.expiryWarningDays}
              maxCount={envelope.reminderMaxCount}
              shared={envelope.deliveryMethod !== "EMAIL"}
              mailOff={transport?.kind === "outbox"}
              canUpdate={canUpdate}
            />
          ) : null}
          <DeliveryRulesCard envelope={envelope} sendsBy={sendsBy} filings={filings} sharePointOn={sharePoint !== null} clientsFolder={filings.length > 0 ? await loadClientsFolderName(ctx) : undefined} />
          {completed ? <DistributionCard envelope={envelope} /> : null}
          <AuditTrailCard envelope={envelope} sendsBy={sendsBy} staffNames={staffNames} staffEmails={staffEmails} />
        </aside>
      </div>
    </>
  );
}
