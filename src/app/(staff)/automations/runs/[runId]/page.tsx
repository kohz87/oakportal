import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { formatDateTime } from "@/lib/time/format";
import { hasPermission } from "@/lib/permissions/has-permission";
import { TRIGGER_LABEL } from "@/server/automations/automation-labels";
import { getAutomationRun } from "@/server/automations/get-automation-run";
import { listRunTemplateChoices } from "@/server/automations/list-run-template-choices";
import { loadCompanyChoices } from "../../../_shared/load-company-choices";
import { RUN_HISTORY_LIMIT } from "@/server/automations/run-history-limit";
import { RunFactsCard } from "../../_components/RunFactsCard";
import { RunTimeline } from "../../_components/RunTimeline";
import { stepOutput } from "../../_lib/step-output";

export const metadata: Metadata = { title: "Run · Oakportal" };

// One run: what happened, the steps with their state in words (Retry and Dismiss when a step needs a person), and the history of changes made.
export default async function Page({ params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  const ctx = await requireCtx();
  let run;
  try {
    run = await getAutomationRun(ctx, { runId });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const canApprove = await hasPermission(ctx, "automations", "approve");
  const waitsForCompany = run.steps.some((step) => step.status === "NEEDS_ATTENTION" && step.needsInput === "company");
  // Null when the viewer may not read companies.
  const companies = waitsForCompany && canApprove ? await loadCompanyChoices(ctx) : null;
  const waitsForTemplate = run.steps.some((step) => step.status === "NEEDS_ATTENTION" && step.needsInput === "template");
  // Null when the viewer may not read templates.
  const templates = waitsForTemplate && canApprove ? await listRunTemplateChoices(ctx) : null;
  const signing = run.event.trigger === "ENVELOPE_COMPLETED";
  const finalised = run.event.trigger === "DOCUMENT_FINALISED";
  const newCompany = run.event.trigger === "COMPANY_CREATED";
  const subjectTitle = signing ? "Signing" : finalised ? "Document" : newCompany ? "Company" : "Response";
  const subjectHref = signing ? run.signingHref : finalised ? run.documentHref : newCompany ? run.companyHref : run.responseHref;
  const responseLabel = signing ? "A completed signing" : finalised ? "A finalised document" : newCompany ? "A new company" : run.event.formTitle ? run.event.formTitle + ": a response" : "A response";
  const outcomeLine = run.outcome.label + (run.automationArchived ? " · the automation is archived" : "");
  return (
    <>
      <PageHead
        back={"/automations/" + run.automationId + "/runs"}
        title={"Run of " + run.automationName}
        subtitle={outcomeLine + " · " + formatDateTime(run.createdAt)}
      />
      <RunFactsCard
        triggerLabel={TRIGGER_LABEL[run.event.trigger as keyof typeof TRIGGER_LABEL] ?? "A trigger"}
        subjectTitle={subjectTitle}
        responseLabel={responseLabel}
        responseHref={subjectHref}
        rules={run.rules}
        causedBy={run.event.actorName}
        occurredAtText={formatDateTime(run.event.occurredAt)}
        skipReason={run.skipReason}
        facts={run.facts}
        factsTitle={newCompany ? "Company details it was checked on" : undefined}
      />
      <Card title="Steps">
        <RunTimeline
          canApprove={canApprove}
          canRetry={!run.automationArchived}
          paused={run.automationPaused}
          steps={run.steps.map((step) => ({
            id: step.id,
            output: stepOutput(step, run),
            position: step.position,
            actionLabel: step.actionLabel,
            status: step.status,
            attempts: step.attempts,
            lastError: step.lastError,
            resolutionNote: step.resolutionNote,
            needsInput: step.needsInput,
            companies,
            templates,
            finishedAtText: step.finishedAt ? formatDateTime(step.finishedAt) : null,
          }))}
        />
      </Card>
      <Card title="History">
        {run.audit.length === 0 ? <p className="foot-note">Nothing has been changed for this run yet.</p> : null}
        <ul className="list">
          {run.audit.map((row, index) => (
            <li key={index}>
              {formatDateTime(row.at)} · {row.summary} · {row.actorName}
            </li>
          ))}
        </ul>
        {run.audit.length >= RUN_HISTORY_LIMIT ? <p className="foot-note">Showing the newest {RUN_HISTORY_LIMIT} entries.</p> : null}
      </Card>
    </>
  );
}
