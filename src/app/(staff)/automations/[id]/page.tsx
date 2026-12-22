import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { STATUS_LABEL } from "@/server/automations/automation-labels";
import { findEnableProblems } from "@/server/automations/find-enable-problems";
import { getAutomation } from "@/server/automations/get-automation";
import { listFormChoices } from "@/server/automations/list-form-choices";
import { listFormQuestions } from "@/server/automations/list-form-questions";
import { listRecentResponses } from "@/server/automations/list-recent-responses";
import { listStepChoices } from "@/server/automations/list-step-choices";
import { AutomationBuilder } from "../_components/AutomationBuilder";

export const metadata: Metadata = { title: "Automation · Oakportal" };

const RUNS_FOR = {
  FORM_SUBMITTED: "runs for each new response",
  ENVELOPE_COMPLETED: "runs for each completed signing",
  DOCUMENT_FINALISED: "runs for each finalised document",
  COMPANY_CREATED: "runs for each new company",
} as const;

// The builder for one automation. Archived ones are shown read-only, with their history one click away.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireCtx();
  let detail;
  try {
    detail = await getAutomation(ctx, { automationId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const archived = detail.status === "ARCHIVED";
  const [canUpdate, canApprove, canDelete, canSeeResponses] = await Promise.all([
    hasPermission(ctx, "automations", "update"),
    hasPermission(ctx, "automations", "approve"),
    hasPermission(ctx, "automations", "delete"),
    hasPermission(ctx, "forms", "read"),
  ]);
  const canEdit = canUpdate && !archived && (detail.status === "DRAFT" || detail.status === "PAUSED");
  const canTurnOn = canApprove && !archived;
  const [forms, questions, problems, responses, choices] = await Promise.all([
    canUpdate ? listFormChoices(ctx) : Promise.resolve([]),
    detail.formId ? listFormQuestions(ctx, detail.formId) : Promise.resolve([]),
    canTurnOn ? findEnableProblems(ctx, id) : Promise.resolve([]),
    detail.formId && canSeeResponses && !archived ? listRecentResponses(ctx, detail.formId) : Promise.resolve([]),
    listStepChoices(ctx),
  ]);
  const subtitle = archived
    ? "Archived. It no longer runs."
    : detail.status === "PAUSED"
      ? "Paused" + (detail.pausedReason ? ": " + detail.pausedReason : "") + "."
      : STATUS_LABEL[detail.status as keyof typeof STATUS_LABEL] + (detail.status !== "ENABLED" ? " · not running yet" : " · " + RUNS_FOR[detail.trigger]);
  return (
    <>
      <PageHead
        back="/automations"
        title={detail.name}
        subtitle={subtitle}
        actions={
          <ButtonLink href={"/automations/" + id + "/runs"} variant="ghost">
            Run history
          </ButtonLink>
        }
      />
      <AutomationBuilder
        key={detail.revision}
        automationId={id}
        saved={{
          name: detail.name,
          description: detail.description,
          trigger: detail.trigger,
          formId: detail.formId,
          conditions: detail.conditions,
          steps: detail.steps.map((step) => ({ actionType: step.actionType, config: step.config })),
        }}
        savedFormTitle={detail.formTitle}
        status={detail.status}
        forms={forms}
        questions={questions.filter((question) => !question.isIdNumber).map((question) => ({ key: question.key, label: question.label }))}
        idQuestions={questions.filter((question) => question.isIdNumber).map((question) => ({ key: question.key, label: question.label }))}
        templates={choices.templates}
        pipelines={choices.pipelines}
        problems={problems}
        responses={responses}
        canSeeResponses={canSeeResponses}
        canEdit={canEdit}
        canApprove={canTurnOn}
        canArchive={canDelete && !archived}
      />
    </>
  );
}
