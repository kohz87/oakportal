import Link from "next/link";
import type { TaskListFilters, TaskQuickFilter } from "../_lib/read-task-list-filters";
import { buildTaskListHref } from "../_lib/task-filter-href";

export interface TaskQuickChipsProps {
  filters: TaskListFilters;
}

type QuickChip = { quick?: TaskQuickFilter; status?: string; label: string };

const CHIPS: QuickChip[] = [
  { label: "All" },
  { quick: "mine", label: "Owned by me" },
  { quick: "dueThisWeek", label: "Due this week" },
  { status: "IN_PROGRESS", label: "In progress" },
  { quick: "waitingOnClient", label: "Waiting on client" },
  { quick: "overdue", label: "Overdue" },
];

// Quick filter chips. Each one is a link that keeps the view and the other filters.
export function TaskQuickChips({ filters }: TaskQuickChipsProps) {
  return (
    <div className="chips" role="group" aria-label="Quick filters">
      {CHIPS.map((chip) => {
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
