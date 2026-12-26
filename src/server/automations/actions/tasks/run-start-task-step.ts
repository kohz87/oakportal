import { assertAutomationCtx } from "@/lib/ctx/assert-automation-ctx";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { checkAgentAnswers } from "@/server/generation/check-agent-answers";
import { idForEffect } from "../../run/id-for-effect";
import type { AutomationActionInput, AutomationActionOutput } from "../action-adapter";
import { liveCompanyId } from "../records/live-company-id";
import { resolveSubjectCompany } from "../documents/resolve-subject-company";
import { flagStepNeedsInput } from "../documents/flag-step-needs-input";
import { createTaskOnce } from "./create-task-once";
import { latestPublishedVersionId } from "./latest-published-version";
import { readTitleValues } from "./read-title-values";
import { renderTaskTitle } from "./render-task-title";
import { startTaskConfigSchema } from "./start-task-config-schema";

const MS_PER_DAY = 86_400_000;
const CHOSEN_GONE_TEXT = "The company chosen for this step is no longer available. Choose another, then the step runs again.";

// START_TASK (DESIGN 3.9). Starts one task from the pipeline's newest published version, under the automation's own ctx. The task id comes
// from the step's effect key, so a repeat finds the task made before. A subject with no company gives an internal task (no company). A company
// chosen for the run that is no longer live makes the step wait for "Choose company" instead: the task was meant for a company.
// It never runs a stage: people do that.
export async function runStartTaskStep(input: AutomationActionInput): Promise<AutomationActionOutput> {
  assertAutomationCtx(input.ctx);
  const parsed = startTaskConfigSchema.safeParse(input.config ?? {});
  if (!parsed.success) throw new ValidationError("These settings are not valid. Edit the step and save it again.");
  const config = parsed.data;
  const { ctx, claim, effectKey } = input;
  const taskId = idForEffect(effectKey, "task");
  const made = await getScopedDb(ctx).task.findFirst({ where: { id: taskId }, select: { id: true } });
  if (made) return { outputKind: "task", outputRef: made.id };

  const versionId = await latestPublishedVersionId(ctx, config.pipelineId);
  if (!versionId) throw new ValidationError("The pipeline for this step has no published version, so no task can be started from it. Publish it, or choose another.");
  const pipeline = await getScopedDb(ctx).taskPipeline.findFirst({ where: { id: config.pipelineId, deletedAt: null }, select: { name: true } });
  if (!pipeline) throw new NotFoundError("The pipeline for this step no longer exists.");

  const companyId = config.chosenCompanyId ? await liveCompanyId(ctx, config.chosenCompanyId) : await resolveSubjectCompany(ctx, input.subject);
  if (config.chosenCompanyId && !companyId) {
    await flagStepNeedsInput(ctx, claim, "company");
    throw new ValidationError(CHOSEN_GONE_TEXT);
  }
  const values = await readTitleValues(ctx, { subject: input.subject, companyId, pipelineName: pipeline.name });
  const title = renderTaskTitle(config.titleTemplate, values, pipeline.name);
  // The same check as agent-written values: it also catches passport numbers.
  try {
    checkAgentAnswers(["title"], { title });
  } catch {
    throw new ValidationError("The task title would show an ID number, so the task was not made. Change the title template.");
  }
  const dueDate = config.dueInDays === null || config.dueInDays === undefined ? null : singaporeDayKey(new Date(Date.now() + config.dueInDays * MS_PER_DAY));
  const madeId = await createTaskOnce(ctx, {
    taskId,
    claim,
    automationRunId: input.runId,
    data: {
      title,
      pipelineVersionId: versionId,
      companyId,
      internal: companyId === null,
      ownerId: config.ownerUserId ?? input.ownerUserId,
      priority: config.priority,
      dueDate,
    },
  });
  return { outputKind: "task", outputRef: madeId };
}
