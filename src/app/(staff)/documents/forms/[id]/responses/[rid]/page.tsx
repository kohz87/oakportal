import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Card, Icon, KeyValue, PageHead, Pill } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { formatRelativeDateTime } from "@/lib/time/format";
import { deriveResponseStatus } from "@/server/forms/derive-response-status";
import { readIntakeFlags } from "@/server/intake/read-intake-flags";
import { getSubmission } from "@/server/forms/get-submission";
import { givenCompanyName } from "@/server/forms/given-company-name";
import { hasPermission } from "@/lib/permissions/has-permission";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { responseCompanyLabel } from "../../../_lib/response-company-label";
import { responseStatusTone } from "../../../_lib/response-status-tone";
import { MarkReviewedButton } from "./_components/MarkReviewedButton";
import { ResponseAiCard } from "./_components/ResponseAiCard";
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
  const { submission, form, fields, companyName, review, proposal, files, idNumbersMasked } = view;
  // ID numbers kept as imported are shown masked; the same permission as a contact's ID number reveals them (audited).
  const canReveal = idNumbersMasked && ctx.actor === "person" && (await hasPermission(ctx, "contacts", "update"));
  const answers = (submission.answers && typeof submission.answers === "object" ? submission.answers : {}) as Record<string, unknown>;
  const reviewed = review.reviewedAt !== null;
  const status = deriveResponseStatus({ reviewed, flagged: submission.hasUnresolvedAiWarning, sentToIntake: proposal !== null });
  const formTitle = form?.title ?? "Form";
  return (
    <>
      <PageHead
        breadcrumb={
          <>
            <Link href="/documents/forms">Forms</Link> / <Link href={"/documents/forms/" + id}>{formTitle}</Link> / Response
          </>
        }
        title={submission.respondentName ?? "Unnamed respondent"}
        subtitle={"Submitted " + formatRelativeDateTime(submission.submittedAt) + " · " + formTitle}
        actions={
          <>
            <a className={buttonClasses({})} href={"/documents/forms/" + id + "/responses/" + rid + "/pdf"} download>
              <Icon name="docs" size={16} />
              Download PDF
            </a>
            <MarkReviewedButton formId={id} submissionId={rid} reviewed={reviewed} />
            <ButtonLink href="/documents/intake" variant="primary" icon="inbox">Send to intake</ButtonLink>
          </>
        }
      />
      <div className="row">
        <div className="grow esg-col">
          <ResponseAnswersCard fields={fields} answers={answers} />
        </div>
        <div className="side-col">
          <ResponseAiCard flags={readIntakeFlags(proposal?.changes)} hasAiConnector={aiInUse.connector !== null} aiNeedsDefault={aiInUse.needsDefault} canSetUpConnector={await hasPermission(ctx, "connectors", "update")} />
          <ResponseAttachmentsCard
            formId={id}
            submissionId={rid}
            files={files}
            labelOf={(fieldKey) => fields.find((field) => field.key === fieldKey)?.label ?? null}
          />
          {canReveal ? <RevealResponseIdsButton formId={id} submissionId={rid} /> : null}
          <Card title="Record">
            <KeyValue
              pairs={[
                ["Company", responseCompanyLabel(companyName, givenCompanyName(fields, submission.answers))],
                ["Status", <Pill key="status" tone={responseStatusTone(status)}>{reviewed ? "Reviewed" : status}</Pill>],
                ["Respondent email", submission.respondentEmail ?? "Not given"],
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
