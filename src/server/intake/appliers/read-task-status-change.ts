import { AppError } from "@/lib/errors";
import type { TaskStatusAction } from "@/server/tasks/task-transitions";
import { readChangeValue } from "./read-change-value";

const ACTIONS: readonly string[] = ["pause", "resume", "cancel", "complete", "waitClient", "fail", "retry"];

export interface TaskStatusChange {
  taskId: string;
  action: TaskStatusAction;
  fromStatus: string;
  reason: string | null;
}

// The record id, the action and the status the agent saw (the "from" status) from a task-status proposal's changes.
export function readTaskStatusChange(changes: unknown): TaskStatusChange {
  const taskId = readChangeValue(changes, "taskId");
  const action = readChangeValue(changes, "action");
  const fromStatus = readChangeValue(changes, "fromStatus");
  const reason = readChangeValue(changes, "reason");
  if (typeof taskId !== "string" || typeof action !== "string" || !ACTIONS.includes(action) || typeof fromStatus !== "string") {
    throw new AppError("This task proposal has no details to apply.", "CHANGES_INVALID", 422);
  }
  if (action === "fail" && (typeof reason !== "string" || reason.trim() === "")) {
    throw new AppError("This task proposal has no reason for the failure.", "CHANGES_INVALID", 422);
  }
  return {
    taskId,
    action: action as TaskStatusAction,
    fromStatus,
    reason: typeof reason === "string" ? reason.trim().slice(0, 500) : null,
  };
}
