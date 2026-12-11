import { OPEN_TASK_STATUSES } from "./open-task-statuses";
import { overdueBefore } from "./overdue-before";

// The same rule as the Overdue quick filter: still to do, and due before today (Singapore).
export function isTaskOverdue(status: string, dueDate: Date | null, now: Date): boolean {
  if (dueDate === null) return false;
  if (!(OPEN_TASK_STATUSES as string[]).includes(status)) return false;
  return dueDate < overdueBefore(now);
}
