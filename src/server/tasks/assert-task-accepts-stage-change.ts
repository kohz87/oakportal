import { TaskStatus } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";

const HELD_MESSAGE: Partial<Record<TaskStatus, string>> = {
  [TaskStatus.PAUSED]: "This task is paused. Resume it to change stages.",
  [TaskStatus.WAITING_ON_CLIENT]: "This task is waiting on the client. Resume it to change stages.",
  [TaskStatus.FAILED]: "This task has failed. Retry it to change stages.",
  [TaskStatus.CANCELLED]: "This task was cancelled. Reopen it to change stages.",
  [TaskStatus.COMPLETED]: "This task is complete, so its stages can no longer change.",
};

// Stages can only move while the task is open (not paused, waiting on the client, failed, cancelled or completed). The message says why in plain words.
export function assertTaskAcceptsStageChange(current: TaskStatus): void {
  const message = HELD_MESSAGE[current];
  if (message) throw new ValidationError(message);
}
