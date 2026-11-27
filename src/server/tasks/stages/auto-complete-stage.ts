import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { completeTaskStage } from "../complete-task-stage";
import { resumeTask } from "../resume-task";

// Completes a stage because something outside the portal happened (a client answered, a date came, Score reported).
// Runs under a system ctx that may only update tasks. A task waiting on the client is resumed first, since the wait is
// over. It never throws: a stage that is already closed, or a task that is paused or cancelled, is simply left alone,
// so the public submit, upload or report that triggered it is never failed by it. Returns whether the stage completed.
export async function autoCompleteStage(workspaceId: string, stageId: string, actorName: string): Promise<boolean> {
  const ctx = makeSystemCtx(workspaceId, actorName, ["tasks:update"]);
  try {
    const scoped = getScopedDb(ctx);
    const stage = await scoped.taskStage.findFirst({ where: { id: stageId }, select: { taskId: true } });
    if (!stage) return false;
    const task = await scoped.task.findFirst({ where: { id: stage.taskId, deletedAt: null }, select: { status: true } });
    if (!task) return false;
    if (task.status === "WAITING_ON_CLIENT") await resumeTask(ctx, { taskId: stage.taskId });
    await completeTaskStage(ctx, { stageId });
    return true;
  } catch {
    return false;
  }
}
