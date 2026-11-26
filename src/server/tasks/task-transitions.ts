import { TaskStageStatus, TaskStatus } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";
import { deriveTaskStatus } from "./status";

export type TaskStatusAction = "pause" | "resume" | "cancel" | "complete";
export type TransitionStage = { status: TaskStageStatus; isRequired: boolean };

// Returns the status a task moves to, or throws ValidationError when the move is not allowed.
export function nextTaskStatus(
  current: TaskStatus,
  action: TaskStatusAction,
  stages: readonly TransitionStage[],
): TaskStatus {
  if (action === "pause") {
    if (current !== TaskStatus.NOT_STARTED && current !== TaskStatus.IN_PROGRESS) {
      throw new ValidationError("Cannot pause a " + current + " task.");
    }
    return TaskStatus.PAUSED;
  }
  if (action === "resume") {
    if (current !== TaskStatus.PAUSED) throw new ValidationError("Only paused tasks can be resumed.");
    return deriveTaskStatus(stages);
  }
  if (action === "cancel") {
    if (current === TaskStatus.COMPLETED || current === TaskStatus.CANCELLED) {
      throw new ValidationError("Cannot cancel a " + current + " task.");
    }
    return TaskStatus.CANCELLED;
  }
  if (current !== TaskStatus.NOT_STARTED && current !== TaskStatus.IN_PROGRESS) {
    throw new ValidationError("Cannot complete a " + current + " task.");
  }
  const open = stages.some((stage) => stage.isRequired && stage.status !== TaskStageStatus.COMPLETED && stage.status !== TaskStageStatus.SKIPPED);
  if (open) throw new ValidationError("Required stages are still open.");
  return TaskStatus.COMPLETED;
}

// Stages can only move while the task is open (not paused, cancelled or completed).
export function assertTaskAcceptsStageChange(current: TaskStatus): void {
  if (current === TaskStatus.PAUSED || current === TaskStatus.CANCELLED || current === TaskStatus.COMPLETED) {
    throw new ValidationError("Stages cannot change while the task is " + current + ".");
  }
}
