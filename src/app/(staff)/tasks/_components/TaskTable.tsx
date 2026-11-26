"use client";

import { useState } from "react";
import { DataTable, Pill, type DataColumn, ColumnsChooser } from "@/components/ui";
import { resolveVisibleColumns, type ColumnOption } from "@/components/ui/resolve-visible-columns";
import type { TaskRowView } from "../_lib/to-task-view";

const OPTIONS: ColumnOption[] = [
  { key: "companyName", label: "Company", required: true },
  { key: "title", label: "Task" },
  { key: "statusLabel", label: "Status", required: true },
  { key: "stageLabel", label: "Stage" },
  { key: "ownerName", label: "Owner" },
  { key: "dueLabel", label: "Due" },
];

const ALL_COLUMNS: DataColumn<TaskRowView>[] = [
  { key: "companyName", label: "Company", render: (row) => <b>{row.companyName}</b> },
  {
    key: "title",
    label: "Task",
    render: (row) => (
      <span className="stack">
        <span>{row.title}</span>
        <span className="mut">{row.pipelineName}</span>
      </span>
    ),
  },
  { key: "statusLabel", label: "Status", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  { key: "stageLabel", label: "Stage" },
  { key: "ownerName", label: "Owner" },
  { key: "dueLabel", label: "Due", width: "nowrap" },
];

export interface TaskTableProps {
  rows: TaskRowView[];
}

// Task list with a column chooser. The task title links to the task page.
export function TaskTable({ rows }: TaskTableProps) {
  const [chosen, setChosen] = useState<string[]>(OPTIONS.map((option) => option.key));
  const shown = resolveVisibleColumns(OPTIONS, chosen);
  const columns = ALL_COLUMNS.filter((column) => shown.includes(column.key));
  return (
    <>
      <div className="tools">
        <ColumnsChooser tableId="tasks" columns={OPTIONS} value={chosen} onChange={setChosen} />
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowHref={(row) => "/tasks/" + row.id}
        emptyText="No tasks match"
        emptyHint="Try another filter, or create a task."
      />
    </>
  );
}
