import { TaskStatus } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";

// Stages can only move while the task is open (not paused, waiting on the client, failed, cancelled or completed).
export function assertTaskAcceptsStageChange(current: TaskStatus): void {
  const held: readonly TaskStatus[] = [
    TaskStatus.PAUSED,
    TaskStatus.WAITING_ON_CLIENT,
    TaskStatus.FAILED,
    TaskStatus.CANCELLED,
    TaskStatus.COMPLETED,
  ];
  if (held.includes(current)) {
    throw new ValidationError("Stages cannot change while the task is " + current + ".");
  }
}
