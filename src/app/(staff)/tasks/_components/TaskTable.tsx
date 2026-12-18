"use client";

import { useState, type ReactNode } from "react";
import { DataTable, describeEmpty, EmptyClear, Pill, type DataColumn, type DataTableSort, ColumnsChooser, TableToolbar } from "@/components/ui";
import { resolveVisibleColumns, type ColumnOption } from "@/components/ui/resolve-visible-columns";
import { taskDrawerHref } from "../_lib/task-drawer-href";
import type { TaskRowView } from "../_lib/to-task-view";
import { TaskStageSegs } from "./TaskStageSegs";
import { TaskDueValue } from "./TaskDueValue";

const OPTIONS: ColumnOption[] = [
  { key: "companyName", label: "Company", required: true },
  { key: "title", label: "Task" },
  { key: "statusLabel", label: "Status", required: true },
  { key: "stageLabel", label: "Stage" },
  { key: "ownerName", label: "Owner" },
  { key: "dueLabel", label: "Due" },
  { key: "latest", label: "Latest", defaultHidden: true },
];

const ALL_COLUMNS: DataColumn<TaskRowView>[] = [
  { key: "companyName", label: "Company", render: (row) => <b>{row.companyName}</b> },
  { key: "title", label: "Task" },
  { key: "statusLabel", label: "Status", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  {
    key: "stageLabel",
    label: "Stage",
    render: (row) => (
      <>
        <TaskStageSegs position={row.stagePosition} total={row.stageCount} completed={row.status === "COMPLETED"} status={row.status} />
        <span className="mut">{row.stageLabel}</span>
      </>
    ),
  },
  { key: "ownerName", label: "Owner" },
  { key: "dueLabel", label: "Due", width: "nowrap", render: (row) => <TaskDueValue dueLabel={row.dueLabel} overdue={row.overdue} /> },
  { key: "latest", label: "Latest", sortable: false },
];

// Relative column widths: they keep their place when a filter leaves no rows.
const COLUMN_WIDTHS = { companyName: 22, title: 17, statusLabel: "10.5rem", stageLabel: 24, ownerName: 12, dueLabel: "11.5rem", latest: 20 };

export interface TaskTableProps {
  rows: TaskRowView[];
  /** The /tasks link with the current filters; a row adds ?task= to it to open the drawer. */
  hrefBase: string;
  /** The search box, left of the tools row inside the card. */
  search: ReactNode;
  /** The Filters pill, shown beside the column chooser. */
  filters: ReactNode;
  /** The search text and the filters that are on, so an empty result names them, with the link that clears them. */
  searchText: string;
  filterLabels: string[];
  clearHref: string;
  /** The order of the list (the page sorts it on the server, before cutting the page) and the link its headers sort from. */
  sort?: DataTableSort;
}

// Task list card: search on the left, filters and the column chooser on the right. A row opens the drawer.
export function TaskTable({ rows, hrefBase, search, filters, searchText, filterLabels, clearHref, sort }: TaskTableProps) {
  const [chosen, setChosen] = useState<string[]>(OPTIONS.filter((option) => !option.defaultHidden).map((option) => option.key));
  const shown = resolveVisibleColumns(OPTIONS, chosen);
  const columns = ALL_COLUMNS.filter((column) => shown.includes(column.key));
  const empty = describeEmpty({
    noun: "tasks",
    search: searchText,
    filters: filterLabels,
    firstRun: { title: "No tasks to show", hint: "Create a task from a pipeline to see it here." },
  });
  return (
    <>
      <TableToolbar search={search} more={filters} columns={<ColumnsChooser tableId="tasks" columns={OPTIONS} value={chosen} onChange={setChosen} />} />
      <DataTable
        columns={columns}
        columnWidths={COLUMN_WIDTHS}
        keepKeys={["statusLabel", "dueLabel"]}
        hideFirst={["latest", "stageLabel", "ownerName"]}
        rows={rows}
        sort={sort}
        rowKey={(row) => row.id}
        rowHref={(row) => taskDrawerHref(hrefBase, row.id)}
        emptyText={empty.title}
        emptyHint={empty.hint}
        emptyAction={<EmptyClear empty={empty} href={clearHref} />}
      />
    </>
  );
}
