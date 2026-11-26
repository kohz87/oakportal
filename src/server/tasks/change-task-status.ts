import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { requireTaskRow } from "./require-task-row";
import { proposeTaskChange } from "./propose-task-change";
import { nextTaskStatus, type TaskStatusAction } from "./task-transitions";

// Shared by pause, resume, cancel and complete. The rules are in nextTaskStatus.
export async function changeTaskStatus(ctx: Ctx, taskId: string, action: TaskStatusAction) {
  if (ctx.actor === "agent") {
    return proposeTaskChange(ctx, { op: "taskStatus", taskId, action }, "Proposed to " + action + " a task");
  }
  await requirePermission(ctx, "tasks", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const task = await requireTaskRow(tx, taskId);
    const stages = await tx.taskStage.findMany({ where: { taskId }, select: { status: true, isRequired: true } });
    const status = nextTaskStatus(task.status, action, stages);
    await tx.task.update({ where: { id: taskId }, data: { status } });
    await writeAudit(tx, ctx, {
      action: "TASK_STATUS_CHANGED",
      resource: "tasks",
      resourceId: taskId,
      summary: "Changed task " + task.title + " to " + status,
      before: { status: task.status },
      after: { status },
    });
    return { id: taskId, status };
  });
}
