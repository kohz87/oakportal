import type { AgentProposalInput } from "@/server/mcp/propose";
import { TASK_CANCEL_REASON_KEY, TASK_FAILURE_REASON_KEY, TASK_STATUS_KEY } from "@/server/intake/appliers/agent-write-field-keys";
import { nextTaskStatus, type TaskStatusAction, type TransitionStage } from "./task-transitions";
import type { TaskStatus } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";

// The one shape of an agent's task-status proposal, used by the MCP tool and by changeTaskStatus, so both paths can be
// approved by the same applier. The approver sees the status the task would move to; the proposal keeps the status the agent
// saw, and the applier refuses if the task has moved on. A failure or cancellation reason is its own field.
export function buildTaskStatusProposal(
  task: { id: string; title: string; status: TaskStatus; companyId: string | null },
  stages: readonly TransitionStage[],
  action: TaskStatusAction,
  reason: string | null,
  previous: TaskStatus | null = null,
): AgentProposalInput {
  if (action === "fail" && !reason) throw new ValidationError("Give the reason the task failed.");
  if (action === "cancel" && !reason) throw new ValidationError("Give the reason for cancelling the task.");
  const next = nextTaskStatus(task.status, action, stages, previous);
  return {
    resource: "tasks",
    title: "Task status: " + task.title.slice(0, 200),
    summary: "Proposed to " + action + " the task " + task.title.slice(0, 120) + " (to " + next + ")",
    companyId: task.companyId,
    changes: { op: "taskStatusChange", taskId: task.id, action, fromStatus: task.status, ...(reason ? { reason } : {}) },
    fields: [
      { fieldKey: TASK_STATUS_KEY, label: "Status", incomingValue: next, currentValue: task.status },
      ...(action === "fail" && reason ? [{ fieldKey: TASK_FAILURE_REASON_KEY, label: "Failure reason", incomingValue: reason }] : []),
      ...(action === "cancel" && reason ? [{ fieldKey: TASK_CANCEL_REASON_KEY, label: "Reason for cancelling", incomingValue: reason }] : []),
    ],
  };
}
