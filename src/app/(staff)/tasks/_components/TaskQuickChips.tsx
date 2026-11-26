import Link from "next/link";
import type { TaskListFilters, TaskQuickFilter } from "../_lib/read-task-list-filters";
import { buildTaskListHref } from "../_lib/task-filter-href";

export interface TaskQuickChipsProps {
  filters: TaskListFilters;
}

const CHIPS: { value: TaskQuickFilter | undefined; label: string }[] = [
  { value: undefined, label: "All" },
  { value: "mine", label: "Mine" },
  { value: "dueThisWeek", label: "Due this week" },
  { value: "waitingOnClient", label: "Waiting on client" },
  { value: "overdue", label: "Overdue" },
];

// Quick filter chips. Each one is a link that keeps the view and the other filters.
export function TaskQuickChips({ filters }: TaskQuickChipsProps) {
  return (
    <div className="chips" role="group" aria-label="Quick filters">
      {CHIPS.map((chip) => {
        const on = filters.quick === chip.value;
        return (
          <Link
            key={chip.label}
            href={buildTaskListHref({ ...filters, quick: chip.value })}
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
