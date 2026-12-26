import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";

export interface DefinitionStep {
  position?: unknown;
  actionType?: unknown;
  config?: Record<string, unknown>;
}

const NOUN = { company: "a company", template: "another template" };

// A step that waits for a person's choice, with its run, its automation and a copy of the run's stored definition to write the choice into (planned is the step in it). Like Retry, it is
// refused for an archived automation and a dismissed run, and for a step that waits for something else. No permission check: the callers have checked theirs.
export async function loadWaitingStep(ctx: Ctx, stepRunId: string, needsInput: "company" | "template") {
  const what = NOUN[needsInput];
  const scoped = getScopedDb(ctx);
  const step = await scoped.automationStepRun.findFirst({ where: { id: stepRunId } });
  if (!step) throw new NotFoundError("That step no longer exists.");
  const run = await scoped.automationRun.findFirst({ where: { id: step.runId }, select: { id: true, automationId: true, status: true, definition: true } });
  if (!run) throw new NotFoundError("That step no longer exists.");
  const automation = await scoped.automation.findFirst({ where: { id: run.automationId }, select: { id: true, name: true, status: true, deletedAt: true } });
  if (!automation) throw new NotFoundError("That step no longer exists.");
  if (automation.deletedAt !== null || automation.status === "ARCHIVED") {
    throw new ConflictError("This automation is archived, so its steps cannot be given " + what + ". Make a new one instead.");
  }
  if (run.status === "DISMISSED") throw new ConflictError("This run was dismissed, so its steps cannot be given " + what + ".");
  if (step.status !== "NEEDS_ATTENTION" || step.needsInput !== needsInput) throw new ConflictError("This step is not waiting for a " + needsInput + ".");
  const definition = structuredClone((run.definition ?? {}) as { steps?: DefinitionStep[] });
  const planned = (definition.steps ?? []).find((candidate) => candidate.position === step.position);
  if (!planned) throw new ConflictError("This step is missing from its run, so it cannot be given " + what + ".");
  return { step, run, automation, definition, planned };
}
