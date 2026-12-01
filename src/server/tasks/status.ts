import { TaskStageStatus, TaskStatus } from "@/generated/prisma/client";

const HELD_STATUSES: readonly TaskStatus[] = [
  TaskStatus.PAUSED,
  TaskStatus.WAITING_ON_CLIENT,
  TaskStatus.FAILED,
  TaskStatus.CANCELLED,
];

export type TaskStatusStage = { status: TaskStageStatus };

// A task is COMPLETED when every stage is done or skipped, NOT_STARTED when none has moved, otherwise IN_PROGRESS.
// PAUSED, WAITING_ON_CLIENT, FAILED and CANCELLED are kept when they are the current status: only Resume, Retry or Reopen leaves them.
export function deriveTaskStatus(
  stages: readonly TaskStatusStage[],
  currentStatus?: TaskStatus,
): TaskStatus {
  if (currentStatus && HELD_STATUSES.includes(currentStatus)) {
    return currentStatus;
  }
  if (stages.length === 0 || stages.every((stage) => stage.status === TaskStageStatus.NOT_STARTED)) {
    return TaskStatus.NOT_STARTED;
  }
  if (stages.every((stage) => stage.status === TaskStageStatus.COMPLETED || stage.status === TaskStageStatus.SKIPPED)) {
    return TaskStatus.COMPLETED;
  }
  return TaskStatus.IN_PROGRESS;
}
