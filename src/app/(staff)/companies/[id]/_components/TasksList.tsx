import { DataTable, Pill, type DataColumn } from "@/components/ui";
import { TaskDueValue } from "../../../tasks/_components/TaskDueValue";
import { AD_HOC_PIPELINE_NAME } from "@/server/pipelines/ad-hoc-pipeline-name";
import type { TaskRowView } from "../../../tasks/_lib/to-task-view";
import type { TaskShow } from "./task-show";

const EMPTY: Record<TaskShow, string> = {
  open: "No open tasks",
  done: "No completed tasks yet",
  all: "No tasks for this client yet",
};

export interface TasksListProps {
  rows: TaskRowView[];
  show: TaskShow;
  canCreate: boolean;
}

// The company's tasks as a table (a card per row on a phone). Each row opens its task.
export function TasksList({ rows, show, canCreate }: TasksListProps) {
  const columns: DataColumn<TaskRowView>[] = [
    { key: "title", label: "Task", width: "grow" },
    {
      key: "pipelineName",
      label: "Pipeline and stage",
      render: (row) => (
        <span className="co-task-pipeline">
          {row.pipelineName === "—" || row.pipelineName === AD_HOC_PIPELINE_NAME ? "Ad hoc task" : row.pipelineName + " · " + row.stageLabel}
        </span>
      ),
    },
    { key: "ownerName", label: "Assignee", width: "nowrap" },
    { key: "dueLabel", label: "Due", width: "nowrap", render: (row) => <TaskDueValue dueLabel={row.dueLabel} overdue={row.overdue} /> },
    { key: "statusLabel", label: "Status", width: "nowrap", render: (row) => <Pill tone={row.statusTone}>{row.statusLabel}</Pill> },
  ];
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id}
      rowHref={(row) => "/tasks/" + row.id}
      linkKey="title"
      emptyText={EMPTY[show]}
      emptyHint={show === "open" && canCreate ? "Use New task to start one." : undefined}
    />
  );
}
