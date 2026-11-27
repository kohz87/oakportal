import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, KeyValue, PageHead, Pill } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ScoreWorkingSlot } from "@/components/score/ScoreWorkingSlot";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDate } from "@/lib/time/format";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { listCompanies } from "@/server/companies/list-companies";
import { canHandToScore } from "@/server/score/can-hand-to-score";
import { getTask } from "@/server/tasks/get-task";
import { approvalDecisionMode } from "@/server/tasks/stages/approval-decision-mode";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { taskStatusView } from "../_lib/task-status-view";
import { CurrentStageCard } from "./_components/CurrentStageCard";
import { EditTaskForm } from "./_components/EditTaskForm";
import { StageList } from "./_components/StageList";
import { TaskFailureNote } from "./_components/TaskFailureNote";
import { TaskStatusActions } from "./_components/TaskStatusActions";
import { findCurrentStage } from "./_lib/find-current-stage";
import { withCurrentOption } from "./_lib/with-current-option";
import type { TaskDetail } from "./_lib/task-detail-types";

export const metadata: Metadata = { title: "Task · Oakportal" };

type PageProps = {
  params: Promise<{ id: string }>;
};

const OPEN_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "PAUSED"];

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  const ctx = await requireCtx();
  let detail: TaskDetail;
  try {
    detail = await getTask(ctx, { taskId: id });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
  const [canCompanies, members] = await Promise.all([hasPermission(ctx, "companies", "read"), listWorkspaceMembers(ctx)]);
  const companies = canCompanies ? await listCompanies(ctx, { limit: 500 }) : null;
  const { task, stages } = detail;
  const scoreOn = await canHandToScore(ctx, "PIPELINE_STEP");
  const status = taskStatusView(task.status);
  const current = findCurrentStage(stages);
  const approvalMode = current?.actionType === "APPROVAL" ? await approvalDecisionMode(ctx, current.id) : "NONE";
  const companyList = companies ? companies.rows.map((row) => ({ value: row.id, label: row.name })) : null;
  const companyOptions = companyList ? withCurrentOption(companyList, task.company) : null;
  const ownerOptions = withCurrentOption(
    members.map((member) => ({ value: member.id, label: member.name })),
    task.owner,
  );
  const subtitle = (task.pipeline?.name ?? "Ad hoc task") + " · " + (task.company?.name ?? "No company");
  return (
    <>
      <PageHead
        breadcrumb={<Link href="/tasks">Tasks</Link>}
        title={task.title}
        subtitle={subtitle}
        actions={
          <>
            <HandToScoreSlot kind="PIPELINE_STEP" resource="tasks" resourceId={task.id} />
            <TaskStatusActions taskId={task.id} status={task.status} />
          </>
        }
      />
      <ScoreWorkingSlot resource="tasks" resourceId={task.id} />
      <div className="row">
        <Card title="Stages" subtitle={stages.length + " stages"} className="grow">
          <TaskFailureNote taskId={task.id} status={task.status} reason={task.failureReason} />
          <StageList stages={stages} currentId={current?.id ?? null} ownerName={task.owner?.name ?? "Unassigned"} taskStatus={status} />
        </Card>
        <aside className="side-col">
          {current && OPEN_STATUSES.includes(task.status) ? (
            <CurrentStageCard stage={current} companies={companyOptions} scoreOn={scoreOn} approvalMode={approvalMode} taskHasDueDate={task.dueDate !== null || task.deadlineOccurrenceId !== null} />
          ) : null}
          <Card title="Task details">
            <KeyValue
              pairs={[
                ["Status", <Pill key="status" tone={status.tone}>{status.label}</Pill>],
                ["Owner", task.owner?.name ?? "Unassigned"],
                ["Due", task.dueDate ? formatDate(task.dueDate) : "No date"],
                ["Priority", humanizeEnum(task.priority)],
                ["Created", formatDate(task.createdAt)],
              ]}
            />
            <EditTaskForm
              taskId={task.id}
              title={task.title}
              description={task.description ?? ""}
              companyId={task.company?.id ?? ""}
              ownerId={task.owner?.id ?? ""}
              dueDate={task.dueDate ? storedDayKey(task.dueDate) : ""}
              priority={task.priority}
              companies={companyOptions}
              owners={ownerOptions}
            />
          </Card>
        </aside>
      </div>
    </>
  );
}
