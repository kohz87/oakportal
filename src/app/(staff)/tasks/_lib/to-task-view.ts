import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { PillTone } from "@/components/ui";
import type { listTasks } from "@/server/tasks/list-tasks";
import { latestNote } from "./latest-note";
import { taskStatusView } from "./task-status-view";
import { weekdayDueLabel } from "./weekday-due-label";

export type TaskListRow = Awaited<ReturnType<typeof listTasks>>["rows"][number];

// What the task table and board show for one task.
export type TaskRowView = {
  id: string;
  title: string;
  companyName: string;
  pipelineName: string;
  status: string;
  statusLabel: string;
  statusTone: PillTone;
  stageName: string | null;
  stagePosition: number | null;
  stageLabel: string;
  ownerName: string;
  dueDate: Date | null;
  dueLabel: string;
  latest: string;
};

// Turns a list row from the service into display text.
export function toTaskView(row: TaskListRow, now: Date = new Date()): TaskRowView {
  const status = taskStatusView(row.status);
  const stage = row.currentStage;
  let stageLabel = "—";
  if (stage) stageLabel = stage.name;
  else if (row.status === "COMPLETED") stageLabel = "Done";
  return {
    id: row.id,
    title: row.title,
    companyName: row.company?.name ? shortCompanyName(row.company.name) : "No company",
    pipelineName: row.pipeline?.name ?? "—",
    status: row.status,
    statusLabel: status.label,
    statusTone: status.tone,
    stageName: stage ? stage.name : null,
    stagePosition: stage ? stage.position : null,
    stageLabel,
    ownerName: row.owner?.name ?? "Unassigned",
    dueDate: row.dueDate,
    dueLabel: row.dueDate ? weekdayDueLabel(row.dueDate, now) : "No date",
    latest: latestNote({
      status: row.status,
      failureReason: row.failureReason,
      stageName: stage ? stage.name : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }),
  };
}
