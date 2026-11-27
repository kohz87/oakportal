import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { pickCurrentStage } from "../pick-current-stage";
import { autoCompleteStage } from "./auto-complete-stage";
import { computeWaitTarget } from "./compute-wait-target";

// Completes the Wait until a date stages whose day has come (today in Singapore, or earlier). Only the task's current
// stage waits, and only on a task that is open. A stage that cannot complete (a paused task) is tried again next run, so
// running it twice does nothing new. A failure on one stage never stops the others. Returns how many completed.
export async function advanceWaitUntilStages(workspaceId: string, now: Date): Promise<number> {
  const ctx = makeSystemCtx(workspaceId, "Wait until a date", ["tasks:read"]);
  const scoped = getScopedDb(ctx);
  const today = singaporeDayKey(now);
  const waiting = await scoped.taskStage.findMany({
    where: { actionType: "WAIT_UNTIL", status: { in: ["NOT_STARTED", "IN_PROGRESS"] }, task: { deletedAt: null, status: { in: ["NOT_STARTED", "IN_PROGRESS"] } } },
    select: { id: true, taskId: true, actionConfig: true },
  });
  let done = 0;
  for (const stage of waiting) {
    try {
      const siblings = await scoped.taskStage.findMany({ where: { taskId: stage.taskId }, select: { id: true, position: true, status: true } });
      if (pickCurrentStage(siblings)?.id !== stage.id) continue;
      const task = await scoped.task.findFirst({ where: { id: stage.taskId }, select: { dueDate: true, deadlineOccurrenceId: true } });
      const deadline = task?.deadlineOccurrenceId
        ? await scoped.deadlineOccurrence.findFirst({ where: { id: task.deadlineOccurrenceId }, select: { operativeDueDate: true } })
        : null;
      const target = computeWaitTarget(stage.actionConfig, task?.dueDate ?? null, deadline?.operativeDueDate ?? null);
      if (target !== null && target <= today && (await autoCompleteStage(workspaceId, stage.id, "Wait until a date", "WAIT_UNTIL"))) done++;
    } catch {
      // One stage failing does not stop the rest.
    }
  }
  return done;
}
