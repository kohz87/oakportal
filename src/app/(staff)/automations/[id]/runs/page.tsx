import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink, PageHead, Pager } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { formatDateTime } from "@/lib/time/format";
import { NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { clampPage } from "@/lib/sort/clamp-page";
import { firstParam } from "@/lib/url/first-param";
import { readPage } from "@/lib/url/read-page";
import { countAutomationRuns } from "@/server/automations/count-automation-runs";
import { getAutomation } from "@/server/automations/get-automation";
import { listAutomationRuns } from "@/server/automations/list-automation-runs";
import { stepStateText } from "../../_lib/step-state-text";
import { isRealDay } from "../../_lib/is-real-day";
import { RunsFilterForm } from "../../_components/RunsFilterForm";
import { RunsTable, type RunRow } from "../../_components/RunsTable";

export const metadata: Metadata = { title: "Run history · Oakportal" };

const PAGE_SIZE = 50;
const OUTCOMES = ["all", "done", "skipped", "attention", "dismissed", "running"] as const;

// The run history of one automation: when each run happened, who caused it, the response, the outcome and the steps.
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const query = await searchParams;
  const ctx = await requireCtx();
  let automation;
  try {
    automation = await getAutomation(ctx, { automationId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const outcome = OUTCOMES.find((value) => value === firstParam(query.outcome)) ?? "all";
  const sinceParam = firstParam(query.since) ?? "";
  const since = isRealDay(sinceParam) ? sinceParam : "";
  // The response page needs forms:read, so there is no link without it.
  const canSeeResponses = await hasPermission(ctx, "forms", "read");
  const canSeeSignings = await hasPermission(ctx, "esigning", "read");
  const canSeeDocuments = await hasPermission(ctx, "generation", "read");
  const canSeeCompanies = await hasPermission(ctx, "companies", "read");
  const filter = { automationId: id, outcome, since: since || undefined };
  // Count first, so a page past the end (or one the last run just left) reads the last page, never an empty table.
  const total = await countAutomationRuns(ctx, filter);
  const page = clampPage(readPage(query.page), total, PAGE_SIZE);
  const runs = await listAutomationRuns(ctx, { ...filter, page, limit: PAGE_SIZE });
  const filterQuery = new URLSearchParams();
  if (outcome !== "all") filterQuery.set("outcome", outcome);
  if (since) filterQuery.set("since", since);
  const rows: RunRow[] = runs.map((run) => ({
    id: run.id,
    when: formatDateTime(run.createdAt),
    causedBy: run.causedBy,
    subject: run.trigger === "COMPANY_CREATED" ? "Company" : run.trigger === "ENVELOPE_COMPLETED" ? "Signing" : run.trigger === "DOCUMENT_FINALISED" ? "Document" : run.formId ? "Form response" : "Response",
    subjectHref:
      run.trigger === "COMPANY_CREATED"
        ? canSeeCompanies ? "/companies/" + run.subjectId : null
        : run.trigger === "ENVELOPE_COMPLETED"
        ? canSeeSignings ? "/documents/esigning/" + run.subjectId : null
        : run.trigger === "DOCUMENT_FINALISED"
        ? canSeeDocuments ? "/documents/generated/" + run.subjectId : null
        : canSeeResponses && run.formId ? "/documents/forms/" + run.formId + "/responses/" + run.subjectId : null,
    outcome: run.outcome.label,
    outcomeTone: run.outcome.tone,
    steps: run.stepStatuses.length === 0 ? "No steps" : run.stepStatuses.map((status) => stepStateText(status).label).join(", "),
  }));
  return (
    <>
      <PageHead
        title={"Run history · " + automation.name}
        subtitle="Each time this automation was triggered. Open a run to see what it checked and what it did."
        actions={
          <ButtonLink href={"/automations/" + id} variant="ghost">
            Back to automation
          </ButtonLink>
        }
      />
      <RunsFilterForm outcome={outcome} since={since} />
      <RunsTable rows={rows} />
      <Pager page={page} pageSize={PAGE_SIZE} total={total} baseHref={"/automations/" + id + "/runs" + (filterQuery.size ? "?" + filterQuery.toString() : "")} noun={["run", "runs"]} label="Run pages" />
    </>
  );
}
