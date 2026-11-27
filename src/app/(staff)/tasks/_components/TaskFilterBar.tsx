"use client";

import type { ReactNode } from "react";
import { Button, type SelectOption, MoreMenu } from "@/components/ui";
import type { TaskListFilters } from "../_lib/read-task-list-filters";
import { TaskFilterFields } from "./TaskFilterFields";

export interface TaskFilterBarProps {
  filters: TaskListFilters;
  companies: SelectOption[] | null;
  owners: SelectOption[];
  /** The search box, passed on the board, which has no search row of its own. */
  search?: ReactNode;
}

// The filters sit behind the card's "..." menu (the mockup has no Filters pill). The selects apply on change;
// without JavaScript the noscript form below does the same with a plain GET.
export function TaskFilterBar({ filters, companies, owners, search }: TaskFilterBarProps) {
  return (
    <>
      <MoreMenu label="More filters">
        {() => (
          <div className="stack">
            {search}
            <TaskFilterFields filters={filters} companies={companies} owners={owners} />
          </div>
        )}
      </MoreMenu>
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
