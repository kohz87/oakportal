import type { TaskStageActionType } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { assertTaskAcceptsStageChange } from "../assert-task-accepts-stage-change";
import { pickCurrentStage } from "../pick-current-stage";

// Loads a stage of the given type that is the task's current open stage, with its task. Throws when it is not.
export async function loadRunnableStage(ctx: Ctx, stageId: string, actionType: TaskStageActionType) {
  const scoped = getScopedDb(ctx);
  const stage = await scoped.taskStage.findFirst({
    where: { id: stageId },
    select: { id: true, taskId: true, name: true, status: true, actionType: true, actionConfig: true, linkedRecordId: true, decision: true, decidedAt: true, decidedByName: true },
  });
  if (!stage) throw new NotFoundError("Stage not found.");
  if (stage.actionType !== actionType) throw new ValidationError("This is not a " + actionType + " stage.");
  if (stage.status === "COMPLETED" || stage.status === "SKIPPED") throw new ConflictError("This stage is already closed.");
  const task = await scoped.task.findFirst({
    where: { id: stage.taskId, deletedAt: null },
    select: { id: true, title: true, status: true, companyId: true, dueDate: true, deadlineOccurrenceId: true },
  });
  if (!task) throw new NotFoundError("Task not found.");
  assertTaskAcceptsStageChange(task.status);
  const siblings = await scoped.taskStage.findMany({ where: { taskId: task.id }, select: { id: true, position: true, status: true } });
  if (pickCurrentStage(siblings)?.id !== stage.id) throw new ConflictError("This is not the current stage of the task.");
  return { stage, task };
}
