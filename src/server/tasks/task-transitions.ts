import { TaskStageStatus, TaskStatus } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";
import { resumeTargetStatus } from "./resume-target-status";
import { deriveTaskStatus } from "./status";

export type TaskStatusAction = "pause" | "resume" | "cancel" | "complete" | "waitClient" | "fail" | "retry" | "reopen";
export type TransitionStage = { status: TaskStageStatus; isRequired: boolean; actionType?: string; decision?: string | null };

// Returns the status a task moves to, or throws ValidationError when the move is not allowed.
export function nextTaskStatus(
  current: TaskStatus,
  action: TaskStatusAction,
  stages: readonly TransitionStage[],
  previous?: TaskStatus | null,
): TaskStatus {
  if (action === "pause") {
    if (current !== TaskStatus.NOT_STARTED && current !== TaskStatus.IN_PROGRESS) {
      throw new ValidationError("Cannot pause a " + current + " task.");
    }
    return TaskStatus.PAUSED;
  }
  if (action === "waitClient") {
    if (current !== TaskStatus.NOT_STARTED && current !== TaskStatus.IN_PROGRESS) {
      throw new ValidationError("Cannot mark a " + current + " task as waiting on the client.");
    }
    return TaskStatus.WAITING_ON_CLIENT;
  }
  if (action === "fail") {
    if (current !== TaskStatus.NOT_STARTED && current !== TaskStatus.IN_PROGRESS && current !== TaskStatus.WAITING_ON_CLIENT) {
      throw new ValidationError("Cannot mark a " + current + " task as failed.");
    }
    return TaskStatus.FAILED;
  }
  if (action === "retry") {
    if (current !== TaskStatus.FAILED) throw new ValidationError("Only failed tasks can be retried.");
    return deriveTaskStatus(stages);
  }
  if (action === "resume") {
    if (current !== TaskStatus.PAUSED && current !== TaskStatus.WAITING_ON_CLIENT) {
      throw new ValidationError("Only paused tasks, or tasks waiting on the client, can be resumed.");
    }
    // Back to where it was before it was paused or marked waiting.
    return resumeTargetStatus(deriveTaskStatus(stages), previous);
  }
  if (action === "reopen") {
    if (current !== TaskStatus.CANCELLED) throw new ValidationError("Only cancelled tasks can be reopened.");
    // Never straight to Completed: a person finishes it again on purpose, so it comes back In progress.
    const derived = deriveTaskStatus(stages);
    return derived === TaskStatus.COMPLETED ? TaskStatus.IN_PROGRESS : derived;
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
  // An Approval stage is never skipped past: while one is open and undecided the task cannot be completed, required or not.
  const undecidedApproval = stages.some(
    (stage) => stage.actionType === "APPROVAL" && stage.status !== TaskStageStatus.COMPLETED && stage.status !== TaskStageStatus.SKIPPED && stage.decision !== "APPROVED",
  );
  if (undecidedApproval) throw new ValidationError("An approval is still waiting for its approver.");
  const open = stages.some((stage) => stage.isRequired && stage.status !== TaskStageStatus.COMPLETED && stage.status !== TaskStageStatus.SKIPPED);
  if (open) throw new ValidationError("Required stages are still open.");
  return TaskStatus.COMPLETED;
}
