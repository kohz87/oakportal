"use client";

import { useState, type ReactNode } from "react";
import { DataTable, Pill, type DataColumn, ColumnsChooser } from "@/components/ui";
import { resolveVisibleColumns, type ColumnOption } from "@/components/ui/resolve-visible-columns";
import { taskDrawerHref } from "../_lib/task-drawer-href";
import type { TaskRowView } from "../_lib/to-task-view";
import { TaskStageSegs } from "./TaskStageSegs";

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
        <TaskStageSegs position={row.stagePosition} completed={row.status === "COMPLETED"} status={row.status} />
        <span className="mut">{row.stageLabel}</span>
      </>
    ),
  },
  { key: "ownerName", label: "Owner" },
  { key: "dueLabel", label: "Due", width: "nowrap" },
  { key: "latest", label: "Latest" },
];

// Relative column widths: they keep their place when a filter leaves no rows.
const COLUMN_WIDTHS = { companyName: 20, title: 24, statusLabel: "10.5rem", stageLabel: 18, ownerName: 14, dueLabel: "8.5rem", latest: 20 };

export interface TaskTableProps {
  rows: TaskRowView[];
  /** The /tasks link with the current filters; a row adds ?task= to it to open the drawer. */
  hrefBase: string;
  /** The search box, left of the tools row inside the card. */
  search: ReactNode;
  /** The Filters pill, shown beside the column chooser. */
  filters: ReactNode;
}

// Task list card: search on the left, filters and the column chooser on the right. A row opens the drawer.
export function TaskTable({ rows, hrefBase, search, filters }: TaskTableProps) {
  const [chosen, setChosen] = useState<string[]>(OPTIONS.filter((option) => !option.defaultHidden).map((option) => option.key));
  const shown = resolveVisibleColumns(OPTIONS, chosen);
  const columns = ALL_COLUMNS.filter((column) => shown.includes(column.key));
  return (
    <>
      <div className="tools">
        <>{search}</>
        <div className="tools-r">
          <>{filters}</>
          <ColumnsChooser tableId="tasks" columns={OPTIONS} value={chosen} onChange={setChosen} />
        </div>
      </div>
      <DataTable
        columns={columns}
        columnWidths={COLUMN_WIDTHS}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => taskDrawerHref(hrefBase, row.id)}
        emptyText="No tasks to show"
        emptyHint="Create a task from a pipeline, or try another filter."
      />
    </>
  );
}
