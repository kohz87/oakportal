import { ClipName, EmptyState, Pill } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { getTask } from "@/server/tasks/get-task";
import { formatDate } from "@/lib/time/format-date";
import { isTaskOverdue } from "@/server/tasks/is-task-overdue";
import { drawerNote } from "../_lib/drawer-note";
import { taskStatusView } from "../_lib/task-status-view";
import { TaskFailureNote } from "../[id]/_components/TaskFailureNote";
import { StageList } from "../[id]/_components/StageList";
import { findCurrentStage } from "../[id]/_lib/find-current-stage";
import { isLastRequiredStage } from "../[id]/_lib/is-last-required-stage";
import type { TaskDetail } from "../[id]/_lib/task-detail-types";
import { TaskDrawerActions } from "./TaskDrawerActions";
import { TaskDrawerClose } from "./TaskDrawerClose";

// Loads one task for the drawer (mockup taskDrawer): header with the task title, its company, status and due date, and Close, the stage list, one action row, and for a failed task
// the reason. A stale or foreign id shows a plain message instead of an error page.
export async function TaskDrawerBody({ taskId, closeHref }: { taskId: string; closeHref: string }) {
  const ctx = await requireCtx();
  let detail: TaskDetail;
  try {
    detail = await getTask(ctx, { taskId });
  } catch (err) {
    if (err instanceof AppError) return <EmptyState title="Task not found" description={err.message} />;
    throw err;
  }
  const { task, stages } = detail;
  const status = taskStatusView(task.status);
  const current = findCurrentStage(stages);
  const note = drawerNote({
    status: task.status,
    failureReason: task.failureReason,
    stageName: current?.name ?? null,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  });
  return (
    <>
      <div className="card-h drawer-head">
        <div className="stack">
          <span className="mut">
            {(task.pipeline?.name ?? "Ad hoc task") + " · "}
            {task.company ? <ClipName name={task.company.name} /> : "Internal"}
          </span>
          <h2>{task.title}</h2>
          <span className="acts">
            <Pill tone={status.tone}>{status.label}</Pill>
            {isTaskOverdue(task.status, task.dueDate, new Date()) ? <Pill tone="red">Overdue</Pill> : null}
          </span>
          <span className="mut">{task.dueDate ? "Due " + formatDate(task.dueDate) : "No due date"}</span>
          <p className="mut">{note}</p>
        </div>
        <TaskDrawerClose href={closeHref} />
      </div>
      <StageList stages={stages} currentId={current?.id ?? null} ownerName={task.owner?.name ?? "Unassigned"} taskStatus={status} />
      <TaskDrawerActions taskId={task.id} status={task.status} current={current ?? null} isLast={current ? isLastRequiredStage(stages, current) : false} />
      <TaskFailureNote taskId={task.id} status={task.status} reason={task.failureReason} />
    </>
  );
}
