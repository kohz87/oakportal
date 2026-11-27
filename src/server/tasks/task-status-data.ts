import { TaskStatus } from "@/generated/prisma/client";

// What to write on the task row when its status changes. The failure reason and time are kept only while it is FAILED,
// and cleared by any other move (Retry, Cancel and so on).
export function taskStatusData(status: TaskStatus, reason: string | null, now: Date) {
  if (status === TaskStatus.FAILED) return { status, failureReason: reason ?? "No reason given", failedAt: now };
  return { status, failureReason: null, failedAt: null };
}
