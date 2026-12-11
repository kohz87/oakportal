import type { TaskStatus } from "@/generated/prisma/client";

// Statuses of a task that is still to do.
export const OPEN_TASK_STATUSES: TaskStatus[] = ["NOT_STARTED", "IN_PROGRESS", "PAUSED", "WAITING_ON_CLIENT", "FAILED"];
