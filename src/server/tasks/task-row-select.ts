import type { Prisma } from "@/generated/prisma/client";

// Columns of a task row, used by list, detail and write services.
export const TASK_ROW_SELECT = {
  id: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  dueDate: true,
  failureReason: true,
  failedAt: true,
  companyId: true,
  ownerId: true,
  deadlineOccurrenceId: true,
  pipelineVersionId: true,
  snapshotLockedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TaskSelect;
