import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { PillTone } from "@/components/ui";
import type { listTasks } from "@/server/tasks/list-tasks";
import { latestNote } from "./latest-note";
import { taskStatusView } from "./task-status-view";
import { formatDate } from "@/lib/time/format-date";
import { isTaskOverdue } from "@/server/tasks/is-task-overdue";
import { customTaskTitle } from "./custom-task-title";

export type TaskListRow = Awaited<ReturnType<typeof listTasks>>["rows"][number];

// What the task table and board show for one task.
export type TaskRowView = {
  id: string;
  title: string;
  /** The title a person gave the task; null when it was filled in from the pipeline and company. */
  cardTitle: string | null;
  companyName: string;
  pipelineName: string;
  status: string;
  statusLabel: string;
  statusTone: PillTone;
  stageName: string | null;
  stagePosition: number | null;
  stageLabel: string;
  stageCount: number;
  ownerName: string;
  dueDate: Date | null;
  dueLabel: string;
  overdue: boolean;
  latest: string;
};

// Turns a list row from the service into display text.
export function toTaskView(row: TaskListRow, now: Date = new Date()): TaskRowView {
  const status = taskStatusView(row.status);
  const stage = row.currentStage;
  // A completed task still has its last stage; it reads "Done".
  const stageLabel = row.status === "COMPLETED" ? "Done" : (stage?.name ?? "—");
  return {
    id: row.id,
    title: row.title,
    cardTitle: customTaskTitle(row.title, row.pipeline?.name ?? null, row.company?.name ?? null),
    companyName: row.company?.name ? shortCompanyName(row.company.name) : "Internal",
    pipelineName: row.pipeline?.name ?? "—",
    status: row.status,
    statusLabel: status.label,
    statusTone: status.tone,
    stageName: stage ? stage.name : null,
    stagePosition: stage ? stage.position : null,
    stageLabel,
    stageCount: row.stageCount,
    ownerName: row.owner?.name ?? "Unassigned",
    dueDate: row.dueDate,
    dueLabel: row.dueDate ? formatDate(row.dueDate) : "No date",
    overdue: isTaskOverdue(row.status, row.dueDate, now),
    latest: latestNote({
      status: row.status,
      failureReason: row.failureReason,
      stageName: stage ? stage.name : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }),
  };
}
