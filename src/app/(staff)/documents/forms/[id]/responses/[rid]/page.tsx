import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Icon, PageHead, Pill } from "@/components/ui";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { formatRelativeDateTime } from "@/lib/time/format";
import { deriveResponseStatus } from "@/server/forms/derive-response-status";
import { readIntakeFlags } from "@/server/intake/read-intake-flags";
import { readNameCheckResults } from "@/lib/forms/name-check/read-name-check-results";
import { getSubmission } from "@/server/forms/get-submission";
import { givenCompanyName } from "@/server/forms/given-company-name";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listCompanyOptions } from "@/server/companies/list-company-options";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { intakeHref } from "../../../../intake/_lib/intake-href";
import { responseCompanyLabel } from "../../../_lib/response-company-label";
import { responseStatusTone } from "../../../_lib/response-status-tone";
import { readAiReview } from "@/server/forms/read-ai-review";
import { aiReviewDateText } from "./_lib/ai-review-date-text";
import { ResolveAiWarningButton } from "./_components/ResolveAiWarningButton";
import { listResponseHistory } from "@/server/forms/responses/list-response-history";
import { responseReference } from "@/server/forms/responses/response-reference";
import { reviewSetText } from "../../../_lib/review-set-text";
import { findAiReviewAutomation } from "@/server/automations/find-ai-review-automation";
import { listResponseRuns } from "@/server/automations/list-response-runs";
import { ResponseRunsCard } from "./_components/ResponseRunsCard";
import { RerunAiReviewButton } from "./_components/RerunAiReviewButton";
import { ResponseDeleteButton } from "./_components/ResponseDeleteButton";
import { ResponseHistoryCard } from "./_components/ResponseHistoryCard";
import { ResponseReviewCard } from "./_components/ResponseReviewCard";
import { ResponseRecordCard } from "./_components/ResponseRecordCard";
import { ResponseAiCard } from "./_components/ResponseAiCard";
import { ResponseAiReviewCard } from "./_components/ResponseAiReviewCard";
import { ResponseAnswersCard } from "./_components/ResponseAnswersCard";
import { ResponseAttachmentsCard } from "./_components/ResponseAttachmentsCard";
import { RevealResponseIdsButton } from "./_components/RevealResponseIdsButton";

export const metadata: Metadata = { title: "Form response · Oakportal" };

// One response: its answers (ID numbers masked, with an audited reveal), the AI checks, the files sent, and the record it would change.
export default async function Page(props: { params: Promise<{ id: string; rid: string }> }) {
  const { id, rid } = await props.params;
  const ctx = await requireCtx();
  const aiInUse = await findConnectorInUse(ctx, "AI");
  let view;
  try {
    view = await getSubmission(ctx, { formId: id, submissionId: rid });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const { submission, form, fields, removedFields, edited, links, reviewState, tags, proposal, files, idNumbersMasked } = view;
  // ID numbers kept as imported are shown masked; the same permission as a contact's ID number reveals them (audited).
  const canReveal = idNumbersMasked && ctx.actor === "person" && (await hasPermission(ctx, "contacts", "update"));
  const answers = (submission.answers && typeof submission.answers === "object" ? submission.answers : {}) as Record<string, unknown>;
  const status = deriveResponseStatus({ review: reviewState.status, flagged: submission.hasUnresolvedAiWarning, sentToIntake: proposal !== null });
  const formTitle = form?.title ?? "Form";
  const [canUpdate, canDelete, history, reviewer] = await Promise.all([
    ctx.actor === "person" ? hasPermission(ctx, "forms", "update") : Promise.resolve(false),
    ctx.actor === "person" ? hasPermission(ctx, "forms", "delete") : Promise.resolve(false),
    listResponseHistory(ctx, { formId: id, submissionId: rid }),
    reviewState.byId ? loadUserNames(ctx, [reviewState.byId]) : Promise.resolve(new Map<string, string>()),
  ]);
  const reference = responseReference(submission.id);
  // The review an earlier system stored. Staff who can edit forms may clear its warning with a reason.
  const aiReview = readAiReview(submission.metadata);
  const canResolve = submission.hasUnresolvedAiWarning && canUpdate;
  const runs = await listResponseRuns(ctx, submission.id);
  // Asking for a new review needs both permissions and an AI review automation that is on for this form.
  const canRerun =
    canUpdate &&
    (await hasPermission(ctx, "automations", "approve")) &&
    (await hasPermission(ctx, "automations", "read")) &&
    (await findAiReviewAutomation(ctx, id)) !== null;
  const [picksCompany, picksContact, seesIntake] = await Promise.all([hasPermission(ctx, "companies", "read"), hasPermission(ctx, "contacts", "read"), hasPermission(ctx, "intake", "read")]);
  const companyOptions = canUpdate && picksCompany ? await listCompanyOptions(ctx, { includeIds: links.company.id ? [links.company.id] : [] }) : [];
  const hidden = (noun: string) => "Linked (you can't view this " + noun + ")";
  return (
    <>
      <PageHead
        back={"/documents/forms/" + id + "?tab=responses"}
        breadcrumb={
          <>
            <Link href="/documents/forms">Forms</Link> / <Link href={"/documents/forms/" + id}>{formTitle}</Link> / Response
          </>
        }
        title={submission.respondentName?.trim() || submission.respondentEmail?.trim() || "Unnamed respondent"}
        subtitle={"Submitted " + formatRelativeDateTime(submission.submittedAt) + " · " + formTitle}
        actions={
          <>
            <a className={buttonClasses({})} href={"/documents/forms/" + id + "/responses/" + rid + "/pdf"} download>
              <Icon name="docs" size={16} />
              Download PDF
            </a>
            {proposal && seesIntake ? <ButtonLink href={intakeHref(null, proposal.id)} variant="primary" icon="inbox">Open in intake</ButtonLink> : null}
            {canDelete ? <ResponseDeleteButton formId={id} submissionId={rid} /> : null}
          </>
        }
      />
      <div className="row">
        <div className="grow esg-col">
          <ResponseAnswersCard fields={fields} removed={removedFields} edited={edited} answers={answers} nameChecks={readNameCheckResults(submission.metadata)} />
        </div>
        <div className="side-col">
          <ResponseReviewCard
            formId={id}
            submissionId={rid}
            status={reviewState.status}
            setByText={reviewSetText(reviewState, reviewState.byId ? (reviewer.get(reviewState.byId) ?? null) : null)}
            tags={tags}
            canUpdate={canUpdate}
          />
          <ResponseAiReviewCard
            review={aiReview}
            flagged={submission.hasUnresolvedAiWarning}
            processedDateText={aiReviewDateText(aiReview?.processedAt ?? null)}
            resolvedDateText={aiReviewDateText(aiReview?.resolvedAt ?? null)}
          >
            {canResolve ? <ResolveAiWarningButton formId={id} submissionId={rid} /> : null}
          </ResponseAiReviewCard>
          {runs.length > 0 || canRerun ? (
            <ResponseRunsCard runs={runs.map((run) => ({ id: run.id, automationName: run.automationName, outcomeLabel: run.outcome.label, atText: formatRelativeDateTime(run.createdAt) }))}>
              {canRerun ? <RerunAiReviewButton submissionId={rid} /> : null}
            </ResponseRunsCard>
          ) : null}
          <ResponseAiCard flags={readIntakeFlags(proposal?.changes)} hasAiConnector={aiInUse.connector !== null} aiNeedsDefault={aiInUse.needsDefault} canSetUpConnector={await hasPermission(ctx, "connectors", "update")} />
          <ResponseAttachmentsCard
            formId={id}
            submissionId={rid}
            files={files}
            labelOf={(fieldKey) => [...removedFields, ...fields].find((field) => field.key === fieldKey)?.label ?? null}
            canDelete={canDelete}
          />
          {canReveal ? <RevealResponseIdsButton formId={id} submissionId={rid} /> : null}
          <ResponseRecordCard
            formId={id}
            submissionId={rid}
            canUpdate={canUpdate}
            company={{
              id: links.company.id,
              label: links.company.linked ? (links.company.name ? shortCompanyName(links.company.name) : hidden("company")) : null,
              canChoose: picksCompany,
              emptyText: responseCompanyLabel(null, givenCompanyName(fields, submission.answers)),
            }}
            contact={{ id: links.contact.id, label: links.contact.linked ? (links.contact.name ?? hidden("contact")) : null, canChoose: picksContact }}
            companyOptions={companyOptions}
            rows={[
              ["Reference", reference],
              ["Status", <Pill key="status" tone={responseStatusTone(status)}>{status}</Pill>],
              ["Respondent email", submission.respondentEmail ?? "Not given"],
            ]}
          />
          <ResponseHistoryCard entries={history.entries} cut={history.cut} />
        </div>
      </div>
    </>
  );
}
