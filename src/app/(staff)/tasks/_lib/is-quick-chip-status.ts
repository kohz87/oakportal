import type { TaskListFilters } from "./read-task-list-filters";
import { TASK_QUICK_CHIPS } from "./task-quick-chips";

// True when the status filter is just what a quick chip shows as on (the "In progress" chip), so it needs no second removable chip.
export function isQuickChipStatus(filters: Pick<TaskListFilters, "quick" | "status">): boolean {
  return filters.status !== undefined && TASK_QUICK_CHIPS.some((chip) => chip.status === filters.status && chip.quick === filters.quick);
}
