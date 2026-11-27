import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { completeTaskStage } from "../complete-task-stage";
import { assertStageRunPerson } from "./assert-stage-run-person";
import { loadRunnableStage } from "./load-runnable-stage";
import { runStageSchema } from "./stage-run-schemas";

// Agent step stage: a person confirms Score's "done" report with one click ("Confirm and complete"). Only a person may
// do it (an agent is refused, so no agent confirms its own work). It needs tasks:update, runs the normal complete path
// (completeTaskStage, which is permission-checked) and writes its own audit row.
export async function confirmAgentStageReport(ctx: Ctx, input: unknown): Promise<{ stageId: string }> {
  const { stageId } = parseOrThrow(runStageSchema, input);
  await requirePermission(ctx, "tasks", "update");
  assertStageRunPerson(ctx);
  const { stage, task } = await loadRunnableStage(ctx, stageId, "AGENT_STEP");
  if (stage.decidedAt === null) throw new ConflictError("Score has not reported this stage done.");
  await completeTaskStage(ctx, { stageId });
  await getScopedDb(ctx).$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "TASK_STAGE_AGENT_REPORT_CONFIRMED",
      resource: "tasks",
      resourceId: task.id,
      summary: "Confirmed Score's report and completed " + stage.name + " on " + task.title,
      after: { stageId: stage.id, reportedBy: stage.decidedByName ?? null },
    });
  });
  return { stageId: stage.id };
}
