import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { laterOfNow } from "./run/later-of-now";
import { refreshRunStatus } from "./run/refresh-run-status";
import { chooseCompanySchema } from "./choose-company-schema";

interface DefinitionStep {
  position?: unknown;
  actionType?: unknown;
  config?: Record<string, unknown>;
}

// "Choose company": a person picks the company for a step that waits for one. The choice is written into the run's stored definition (the
// settings of that step and of later ones), so the steps run with it, and the step goes back in the queue. Audited under the person's name. Needs the
// approve permission on automations and read on companies. Like Retry, it is refused for an archived automation and a dismissed run.
export async function resumeStepWithCompany(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertNotAgent(ctx, "A company can only be chosen by a person.");
  const { stepRunId, companyId } = parseOrThrow(chooseCompanySchema, input);
  await requirePermission(ctx, "automations", "approve");
  await requirePermission(ctx, "companies", "read");
  const scoped = getScopedDb(ctx);
  const step = await scoped.automationStepRun.findFirst({ where: { id: stepRunId } });
  if (!step) throw new NotFoundError("That step no longer exists.");
  const run = await scoped.automationRun.findFirst({ where: { id: step.runId }, select: { id: true, automationId: true, status: true, definition: true } });
  if (!run) throw new NotFoundError("That step no longer exists.");
  const automation = await scoped.automation.findFirst({ where: { id: run.automationId }, select: { id: true, name: true, status: true, deletedAt: true } });
  if (!automation) throw new NotFoundError("That step no longer exists.");
  if (automation.deletedAt !== null || automation.status === "ARCHIVED") {
    throw new ConflictError("This automation is archived, so its steps cannot be given a company. Make a new one instead.");
  }
  if (run.status === "DISMISSED") throw new ConflictError("This run was dismissed, so its steps cannot be given a company.");
  if (step.status !== "NEEDS_ATTENTION" || step.needsInput !== "company") throw new ConflictError("This step is not waiting for a company.");
  const company = await scoped.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true, name: true } });
  if (!company) throw new ValidationError("That company is not available. Choose another.");

  const definition = structuredClone((run.definition ?? {}) as { steps?: DefinitionStep[] });
  const planned = (definition.steps ?? []).find((candidate) => candidate.position === step.position);
  if (!planned) throw new ConflictError("This step is missing from its run, so it cannot be given a company.");
  planned.config = { ...(planned.config ?? {}), chosenCompanyId: companyId };
  // The choice is for the whole run: a later step that works on the company (a document, a task, or the company handed to Score) with no choice of its own uses it too.
  for (const later of definition.steps ?? []) {
    const usesCompany = later.actionType === "PREPARE_DOCUMENT" || later.actionType === "START_TASK" || (later.actionType === "HAND_TO_SCORE" && later.config?.what === "company");
    if (usesCompany && Number(later.position) > step.position && !later.config?.chosenCompanyId) later.config = { ...(later.config ?? {}), chosenCompanyId: companyId };
  }

  return scoped.$transaction(async (tx) => {
    const at = laterOfNow(new Date());
    const done = await tx.automationStepRun.updateMany({
      where: { id: stepRunId, status: "NEEDS_ATTENTION", needsInput: "company" },
      data: {
        status: "PENDING",
        attempts: 0,
        claimToken: null,
        leaseExpiresAt: null,
        startedAt: null,
        finishedAt: null,
        availableAt: at,
        lastErrorCode: null,
        lastError: null,
        needsInput: null,
        resolvedById: ctx.userId,
        resolvedAt: at,
      },
    });
    if (done.count !== 1) throw new ConflictError("This step changed while you were choosing. Reload and try again.");
    await tx.automationRun.updateMany({ where: { id: run.id }, data: { definition: toInputJson(definition) } });
    await refreshRunStatus(tx, run.id, at);
    await writeAudit(tx, ctx, {
      action: "AUTOMATION_COMPANY_CHOSEN",
      resource: "automations",
      resourceId: run.id,
      summary: "Chose " + company.name + " for a step in automation " + automation.name,
      after: { stepRunId, runId: run.id, automationId: automation.id, position: step.position, companyId: company.id },
    });
    return { id: stepRunId };
  });
}
