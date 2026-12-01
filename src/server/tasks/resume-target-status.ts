import { TaskStatus } from "@/generated/prisma/client";

// The status a resumed task goes back to: the one it had before it was paused or marked waiting (when that is known), unless its stages show it
// has moved on since (all done, or work begun on a task that had not started). Without a known earlier status the stages decide.
export function resumeTargetStatus(derived: TaskStatus, previous: TaskStatus | null | undefined): TaskStatus {
  if (derived === TaskStatus.COMPLETED) return derived;
  if (previous !== TaskStatus.NOT_STARTED && previous !== TaskStatus.IN_PROGRESS) return derived;
  return previous === TaskStatus.IN_PROGRESS || derived === TaskStatus.IN_PROGRESS ? TaskStatus.IN_PROGRESS : TaskStatus.NOT_STARTED;
}
