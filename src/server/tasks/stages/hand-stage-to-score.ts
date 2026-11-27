import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { handToScore } from "@/server/score/hand-to-score";
import { assertStageRunPerson } from "./assert-stage-run-person";
import { isStageClaim } from "./is-stage-claim";
import { loadRunnableStage } from "./load-runnable-stage";
import { recordStageLink } from "./record-stage-link";
import { runStageSchema } from "./stage-run-schemas";
import { withStageClaim } from "./with-stage-claim";

// Agent step stage: hands the task to Score with the PIPELINE_STEP trigger (the existing handToScore, which refuses
// agents and a switched-off trigger) and remembers the job on the stage. Score's DONE report through post_task_report is recorded
// on the stage (recordAgentStageReport) and a person confirms it (confirmAgentStageReport), or completes the stage by hand.
export async function handStageToScore(ctx: Ctx, input: unknown): Promise<{ jobId: string | null; queueId: string | null }> {
  const { stageId } = parseOrThrow(runStageSchema, input);
  await requirePermission(ctx, "tasks", "update");
  assertStageRunPerson(ctx);
  const { stage, task } = await loadRunnableStage(ctx, stageId, "AGENT_STEP");
  if (stage.linkedRecordId && !isStageClaim(stage.linkedRecordId)) throw new ConflictError("This stage was already handed to Score.");
  // Claim the stage before the hand-over, so a double click starts one Score job.
  return withStageClaim(ctx, stage.id, async () => {
    const result = await handToScore(ctx, { kind: "PIPELINE_STEP", resource: "tasks", resourceId: task.id });
    await recordStageLink(ctx, {
      taskId: task.id,
      stageId: stage.id,
      linkedRecordId: result.jobId ?? result.queueId ?? "sent",
      action: "TASK_STAGE_HANDED_TO_SCORE",
      summary: "Handed " + stage.name + " on " + task.title + " to Score",
    });
    return { jobId: result.jobId ?? null, queueId: result.queueId ?? null };
  });
}
