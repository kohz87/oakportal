import { TaskStatus } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";

// Stages can only move while the task is open (not paused, cancelled or completed).
export function assertTaskAcceptsStageChange(current: TaskStatus): void {
  if (current === TaskStatus.PAUSED || current === TaskStatus.CANCELLED || current === TaskStatus.COMPLETED) {
    throw new ValidationError("Stages cannot change while the task is " + current + ".");
  }
}
