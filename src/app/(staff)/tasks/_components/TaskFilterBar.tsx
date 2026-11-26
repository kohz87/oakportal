import { Button, FilterPopover, type SelectOption } from "@/components/ui";
import type { TaskListFilters } from "../_lib/read-task-list-filters";
import { TaskFilterFields } from "./TaskFilterFields";

export interface TaskFilterBarProps {
  filters: TaskListFilters;
  companies: SelectOption[] | null;
  owners: SelectOption[];
}

// The "Filters" pill with its popover. The selects apply on change; without JavaScript the
// noscript form below does the same with a plain GET.
export function TaskFilterBar({ filters, companies, owners }: TaskFilterBarProps) {
  const activeCount = [filters.status, filters.companyId, filters.ownerId].filter(Boolean).length;
  return (
    <>
      <FilterPopover activeCount={activeCount}>
        <TaskFilterFields filters={filters} companies={companies} owners={owners} />
      </FilterPopover>
      <noscript>
        <form method="get" action="/tasks" className="work-filter" aria-label="Filter tasks">
          {filters.view === "board" ? <input type="hidden" name="view" value="board" /> : null}
          {filters.quick ? <input type="hidden" name="quick" value={filters.quick} /> : null}
          {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
          <TaskFilterFields filters={filters} companies={companies} owners={owners} />
          <Button type="submit">Apply filters</Button>
        </form>
      </noscript>
    </>
  );
}
