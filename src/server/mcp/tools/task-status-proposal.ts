import { z } from "zod";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { previousTaskStatus } from "@/server/tasks/previous-task-status";
import { buildTaskStatusProposal } from "@/server/tasks/build-task-status-proposal";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes pausing, resuming, cancelling, completing, marking waiting on the client, marking failed (with a reason) or retrying a task. Cancelling and failing both need a reason. The approver sees the status the task would move to (and the failure or cancellation reason as its own change); the
// proposal keeps the status the agent saw, and the applier refuses if the task has moved on.
export const taskStatusProposalTool = defineMcpTool({
  name: "task_status_proposal",
  inputShape: {
    taskId: z.string().trim().min(1).max(64),
    action: z.enum(["pause", "resume", "cancel", "complete", "waitClient", "fail", "retry"]),
    // Required for "fail" and "cancel".
    reason: z.string().trim().min(1).max(500).optional(),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "tasks", "update");
    const scoped = getScopedDb(ctx);
    const task = await scoped.task.findFirst({
      where: { id: args.taskId, deletedAt: null },
      select: { id: true, title: true, status: true, companyId: true },
    });
    if (!task) throw new NotFoundError("Task not found.");
    const stages = await scoped.taskStage.findMany({ where: { taskId: task.id }, select: { status: true, isRequired: true, actionType: true, decision: true } });
    // A resume goes back to the state the task had before, so the approver sees (and gets) that status.
    const previous = args.action === "resume" ? await previousTaskStatus(scoped, task.id, task.status) : null;
    return createAgentProposal(ctx, buildTaskStatusProposal(task, stages, args.action, args.reason ?? null, previous));
  },
});
