import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { pickCurrentStage } from "../pick-current-stage";

// Score reports back with post_task_report. An agent proposes, it never changes a record directly, so a DONE report does
// not complete anything: when the task's current stage is an Agent step, the report is recorded on the stage (Score's name,
// the time and the report text, cut to the column length) and the stage shows "Score reported done". A person then
// confirms it (confirmAgentStageReport). Any other outcome, any other kind of current stage, or an Agent step that was never
// handed to Score, changes nothing.
// Never throws: the report itself is already saved by the caller. Returns whether the report was recorded on a stage.
export async function recordAgentStageReport(ctx: Ctx, input: { taskId: string; outcome: string; summary: string }): Promise<boolean> {
  if (input.outcome !== "DONE") return false;
  try {
    const scoped = getScopedDb(ctx);
    return await scoped.$transaction(async (tx) => {
      const stages = await tx.taskStage.findMany({
        where: { taskId: input.taskId },
        select: { id: true, name: true, position: true, status: true, actionType: true, linkedRecordId: true },
      });
      const current = pickCurrentStage(stages);
      if (!current || current.actionType !== "AGENT_STEP" || current.status === "COMPLETED" || current.status === "SKIPPED") return false;
      // A stage never handed over to Score has nothing to report on (a stale or stray report is not recorded).
      if (!current.linkedRecordId) return false;
      const note = input.summary.slice(0, 1000);
      await tx.taskStage.update({
        where: { id: current.id },
        data: { decidedByName: ctx.actorName ?? "Score", decidedAt: new Date(), decisionNote: note },
      });
      await writeAudit(tx, ctx, {
        action: "TASK_STAGE_AGENT_REPORTED_DONE",
        resource: "tasks",
        resourceId: input.taskId,
        summary: "Score reported " + current.name + " done; waiting for a person to confirm",
        after: { stageId: current.id },
      });
      return true;
    });
  } catch {
    return false;
  }
}
