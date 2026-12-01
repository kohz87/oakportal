import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { requireTaskRow } from "./require-task-row";
import { createAgentProposal } from "@/server/mcp/propose";
import { NotFoundError } from "@/lib/errors";
import { buildTaskStatusProposal } from "./build-task-status-proposal";
import { previousTaskStatus } from "./previous-task-status";
import { taskStatusData } from "./task-status-data";
import { nextTaskStatus, type TaskStatusAction } from "./task-transitions";

// Shared by pause, resume, cancel (with a reason), reopen, complete, mark waiting on client, mark failed and retry. The rules are in nextTaskStatus.
export async function changeTaskStatus(ctx: Ctx, taskId: string, action: TaskStatusAction, reason: string | null = null) {
  await requirePermission(ctx, "tasks", "update");
  if (ctx.actor === "agent") {
    // Same proposal as the MCP tool builds, so the intake inbox can approve it with the task-status applier.
    const scoped = getScopedDb(ctx);
    const task = await scoped.task.findFirst({ where: { id: taskId, deletedAt: null }, select: { id: true, title: true, status: true, companyId: true } });
    if (!task) throw new NotFoundError("Task not found.");
    const stages = await scoped.taskStage.findMany({ where: { taskId }, select: { status: true, isRequired: true, actionType: true, decision: true } });
    const previous = action === "resume" ? await previousTaskStatus(scoped, taskId, task.status) : null;
    const { proposalId } = await createAgentProposal(ctx, buildTaskStatusProposal(task, stages, action, reason, previous));
    return { kind: "proposed" as const, proposalId, status: "PENDING" as const };
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const task = await requireTaskRow(tx, taskId);
    const stages = await tx.taskStage.findMany({ where: { taskId }, select: { status: true, isRequired: true, actionType: true, decision: true } });
    const previous = action === "resume" ? await previousTaskStatus(tx, taskId, task.status) : null;
    const status = nextTaskStatus(task.status, action, stages, previous);
    await tx.task.update({ where: { id: taskId }, data: taskStatusData(status, reason, new Date()) });
    await writeAudit(tx, ctx, {
      action: "TASK_STATUS_CHANGED",
      resource: "tasks",
      resourceId: taskId,
      summary:
        action === "reopen"
          ? "Reopened task " + task.title + " (now " + status + ")"
          : "Changed task " + task.title + " to " + status + (action === "cancel" && reason ? ". Reason: " + reason : ""),
      before: { status: task.status },
      after: {
        status,
        ...(status === "FAILED" ? { failureReason: reason } : {}),
        ...(action === "cancel" && reason ? { cancellationReason: reason } : {}),
      },
    });
    return { id: taskId, status };
  });
}
