"use client";

import type { ReactNode } from "react";
import { Button, FilterPopover, type SelectOption } from "@/components/ui";
import type { TaskListFilters } from "../_lib/read-task-list-filters";
import { TaskFilterFields } from "./TaskFilterFields";

export interface TaskFilterBarProps {
  filters: TaskListFilters;
  companies: SelectOption[] | null;
  owners: SelectOption[];
  /** The search box, passed on the board, which has no search row of its own: it sits beside the Filters button. */
  search?: ReactNode;
}

// The filters sit behind a labelled Filters button that shows how many are on. The selects apply on change;
// without JavaScript the noscript form below does the same with a plain GET.
export function TaskFilterBar({ filters, companies, owners, search }: TaskFilterBarProps) {
  return (
    <>
      {search}
      <FilterPopover activeCount={[filters.quick, filters.status, filters.companyId, filters.ownerId].filter(Boolean).length} align="right">
        <TaskFilterFields filters={filters} companies={companies} owners={owners} />
      </FilterPopover>
      <noscript>
        <form method="get" action="/tasks" className="work-filter" aria-label="Filter tasks">
          {filters.view === "board" ? <input type="hidden" name="view" value="board" /> : null}
          {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
          <TaskFilterFields filters={filters} companies={companies} owners={owners} />
          <Button type="submit">Apply filters</Button>
        </form>
      </noscript>
    </>
  );
}
