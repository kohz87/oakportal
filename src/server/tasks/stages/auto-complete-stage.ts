import type { TaskStageActionType } from "@/generated/prisma/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { completeTaskStage } from "../complete-task-stage";
import { markTaskWaiting } from "../mark-task-waiting";
import { resumeTask } from "../resume-task";

// Completes a stage because something outside the portal happened (a client answered, a date came). The caller names the
// type of stage it expects: a stage of any other type (an Agent step that needs a person's confirmation, an Approval) is never
// completed here. Runs under a system ctx that may only update tasks. A task waiting on the client is resumed first, since the
// wait is over; if the completion then fails, the task goes back to waiting. It never throws: a stage that is already closed,
// or a task that is paused or cancelled, is simply left alone, so the public submit, upload or job that triggered it is never
// failed by it. Returns whether the stage completed.
export async function autoCompleteStage(workspaceId: string, stageId: string, actorName: string, expectedType: TaskStageActionType): Promise<boolean> {
  const ctx = makeSystemCtx(workspaceId, actorName, ["tasks:update"]);
  let resumedTaskId: string | null = null;
  try {
    const scoped = getScopedDb(ctx);
    const stage = await scoped.taskStage.findFirst({ where: { id: stageId }, select: { taskId: true, actionType: true } });
    if (!stage || stage.actionType !== expectedType) return false;
    const task = await scoped.task.findFirst({ where: { id: stage.taskId, deletedAt: null }, select: { status: true } });
    if (!task) return false;
    if (task.status === "WAITING_ON_CLIENT") {
      await resumeTask(ctx, { taskId: stage.taskId });
      resumedTaskId = stage.taskId;
    }
    await completeTaskStage(ctx, { stageId });
    return true;
  } catch {
    if (resumedTaskId) await markTaskWaiting(ctx, { taskId: resumedTaskId }).catch(() => undefined);
    return false;
  }
}
