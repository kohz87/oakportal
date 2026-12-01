import Link from "next/link";
import type { TaskListFilters } from "../_lib/read-task-list-filters";
import { TASK_QUICK_CHIPS } from "../_lib/task-quick-chips";
import { buildTaskListHref } from "../_lib/task-filter-href";

export interface TaskQuickChipsProps {
  filters: TaskListFilters;
}

// Quick filter chips as in the mockup (the other two quick filters live in the "..." filters menu). Each one is a link that keeps the view and the other filters.
export function TaskQuickChips({ filters }: TaskQuickChipsProps) {
  return (
    <div className="chips" role="group" aria-label="Quick filters">
      {TASK_QUICK_CHIPS.map((chip) => {
        const on = filters.quick === chip.quick && filters.status === chip.status;
        return (
          <Link
            key={chip.label}
            href={buildTaskListHref({ ...filters, quick: chip.quick, status: chip.status })}
            className={on ? "chip on" : "chip"}
            aria-current={on ? "true" : undefined}
          >
            {chip.label}
          </Link>
        );
      })}
    </div>
  );
}
