import { z } from "zod";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { TASK_STATUS_KEY } from "@/server/intake/appliers/agent-write-field-keys";
import { nextTaskStatus } from "@/server/tasks/task-transitions";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes pausing, resuming, cancelling or completing a task. The approver sees the status the task would move to; the
// proposal keeps the status the agent saw, and the applier refuses if the task has moved on.
export const taskStatusProposalTool = defineMcpTool({
  name: "task_status_proposal",
  inputShape: {
    taskId: z.string().trim().min(1).max(64),
    action: z.enum(["pause", "resume", "cancel", "complete"]),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "tasks", "update");
    const scoped = getScopedDb(ctx);
    const task = await scoped.task.findFirst({
      where: { id: args.taskId, deletedAt: null },
      select: { id: true, title: true, status: true, companyId: true },
    });
    if (!task) throw new NotFoundError("Task not found.");
    const stages = await scoped.taskStage.findMany({ where: { taskId: task.id }, select: { status: true, isRequired: true } });
    const next = nextTaskStatus(task.status, args.action, stages);
    return createAgentProposal(ctx, {
      resource: "tasks",
      title: "Task status: " + task.title.slice(0, 200),
      summary: "Proposed to " + args.action + " the task " + task.title.slice(0, 120) + " (to " + next + ")",
      companyId: task.companyId,
      changes: { op: "taskStatusChange", taskId: task.id, action: args.action, fromStatus: task.status },
      fields: [{ fieldKey: TASK_STATUS_KEY, label: "Status", incomingValue: next }],
    });
  },
});
