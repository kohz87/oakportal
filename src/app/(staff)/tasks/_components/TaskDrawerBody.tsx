import { ButtonLink, EmptyState, Pill } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listCompanies } from "@/server/companies/list-companies";
import { getTask } from "@/server/tasks/get-task";
import { taskStatusView } from "../_lib/task-status-view";
import { CurrentStageCard } from "../[id]/_components/CurrentStageCard";
import { TaskFailureNote } from "../[id]/_components/TaskFailureNote";
import { StageList } from "../[id]/_components/StageList";
import { TaskStatusActions } from "../[id]/_components/TaskStatusActions";
import { findCurrentStage } from "../[id]/_lib/find-current-stage";
import type { TaskDetail } from "../[id]/_lib/task-detail-types";

const OPEN_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "PAUSED"];

// Loads one task for the drawer. A stale or foreign id shows a plain message instead of an error page.
export async function TaskDrawerBody({ taskId }: { taskId: string }) {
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
  const canCompanies = await hasPermission(ctx, "companies", "read");
  const companies = canCompanies ? await listCompanies(ctx, { limit: 500 }) : null;
  const companyOptions = companies ? companies.rows.map((row) => ({ value: row.id, label: row.name })) : null;
  return (
    <>
      <div className="stack drawer-head">
        <span className="mut">{task.pipeline?.name ?? "Ad hoc task"}</span>
        <h2>{task.company?.name ?? "No company"}</h2>
        <span>
          <Pill tone={status.tone}>{status.label}</Pill>
        </span>
        <p className="mut">{task.title}</p>
      </div>
      <TaskFailureNote taskId={task.id} status={task.status} reason={task.failureReason} />
      <StageList stages={stages} currentId={current?.id ?? null} ownerName={task.owner?.name ?? "Unassigned"} />
      {current && OPEN_STATUSES.includes(task.status) ? (
        <CurrentStageCard stage={current} companies={companyOptions} />
      ) : null}
      <div className="acts">
        <TaskStatusActions taskId={task.id} status={task.status} />
        <HandToScoreSlot kind="PIPELINE_STEP" resource="tasks" resourceId={task.id} />
        <ButtonLink size="sm" href={"/tasks/" + task.id}>
          Open full page
        </ButtonLink>
      </div>
    </>
  );
}
