import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, ClipName, KeyValue, PageHead, Pill } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ScoreWorkingSlot } from "@/components/score/ScoreWorkingSlot";
import { requireCtx } from "@/lib/auth/require-ctx";
import { NotFoundError } from "@/lib/errors";
import { formatDate } from "@/lib/time/format";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { loadCompanyChoices } from "../../_shared/load-company-choices";
import { canHandToScore } from "@/server/score/can-hand-to-score";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { getTask } from "@/server/tasks/get-task";
import { approvalDecisionMode } from "@/server/tasks/stages/approval-decision-mode";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { isTaskOverdue } from "@/server/tasks/is-task-overdue";
import { stageCountText } from "../../pipelines/_lib/stage-count-text";
import { taskStatusView } from "../_lib/task-status-view";
import { CurrentStageCard } from "./_components/CurrentStageCard";
import { EditTaskForm } from "./_components/EditTaskForm";
import { titleMetadata } from "../../_shared/title-metadata";
import { StageList } from "./_components/StageList";
import { TaskFailureNote } from "./_components/TaskFailureNote";
import { TaskStatusActions } from "./_components/TaskStatusActions";
import { findCurrentStage } from "./_lib/find-current-stage";
import { loadEnvelopeStageChoices } from "./_lib/load-envelope-stage-choices";
import { isLastRequiredStage } from "./_lib/is-last-required-stage";
import { companyOptionsForTask } from "./_lib/archived-company-option";
import { withCurrentOption } from "./_lib/with-current-option";
import type { TaskDetail } from "./_lib/task-detail-types";

export const generateMetadata = titleMetadata("task");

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
  const [companyList, members] = await Promise.all([loadCompanyChoices(ctx, [detail.task.company?.id]), listWorkspaceMembers(ctx)]);
  const { task, stages } = detail;
  const scoreOn = await canHandToScore(ctx, "PIPELINE_STEP");
  const status = taskStatusView(task.status);
  const current = findCurrentStage(stages);
  const approvalMode = current?.actionType === "APPROVAL" ? await approvalDecisionMode(ctx, current.id) : "NONE";
  const companyOptions = companyList ? companyOptionsForTask(companyList, task.company) : null;
  // The Generate Document stage picks from the task company's documents (an internal task, or a person who may not read them, types the ID).
  const documents =
    current?.actionType === "DOCUMENT_GENERATION" && task.company && OPEN_STATUSES.includes(task.status) && (await hasPermission(ctx, "generation", "read"))
      ? (await listGeneratedDocuments(ctx, { companyId: task.company.id, status: "all" })).map((doc) => ({ value: doc.id, label: doc.title + " · " + humanizeEnum(doc.status) }))
      : null;
  // The E-signing stage picks from the task company's envelopes (an internal task, or a person who may not read them, types the ID).
  const envelopeChoices =
    current?.actionType === "ESIGNING" && OPEN_STATUSES.includes(task.status) ? await loadEnvelopeStageChoices(ctx, task.company, task.id) : null;
  // An empty picker points to the wizard, for a person who may generate.
  const canGenerate = documents !== null && documents.length === 0 && (await hasPermission(ctx, "generation", "create"));
  const ownerOptions = withCurrentOption(
    members.map((member) => ({ value: member.id, label: member.name })),
    task.owner,
  );
  const subtitle = (
    <>
      {task.pipeline?.name ?? "Ad hoc task"} · {task.company ? <ClipName name={task.company.name} /> : "Internal"}
    </>
  );
  return (
    <>
      <PageHead
        back="/tasks"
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
        <Card title="Stages" subtitle={stageCountText(stages.length)} className="grow">
          <TaskFailureNote taskId={task.id} status={task.status} reason={task.failureReason} />
          <StageList stages={stages} currentId={current?.id ?? null} ownerName={task.owner?.name ?? "Unassigned"} taskStatus={status} />
        </Card>
        <aside className="side-col">
          {current && OPEN_STATUSES.includes(task.status) ? (
            <CurrentStageCard stage={current} companies={companyOptions} documents={documents} envelopes={envelopeChoices?.envelopes ?? null} envelopeTypedReason={envelopeChoices?.typedReason ?? null} envelopeStartHref={envelopeChoices?.startHref} generateHref={canGenerate && task.company ? "/documents/generate?companyId=" + encodeURIComponent(task.company.id) : undefined} scoreOn={scoreOn} approvalMode={approvalMode} taskHasDueDate={task.dueDate !== null || task.deadlineOccurrenceId !== null} isLast={isLastRequiredStage(stages, current)} paused={task.status === "PAUSED"} />
          ) : null}
          {/* Owner, due date and priority are in the form below, so they show once; only what the form cannot change is listed here. */}
          <Card title="Task details">
            <KeyValue
              pairs={[
                [
                  "Status",
                  <span key="status" className="acts">
                    <Pill tone={status.tone}>{status.label}</Pill>
                    {isTaskOverdue(task.status, task.dueDate, new Date()) ? <Pill tone="red">Overdue</Pill> : null}
                  </span>,
                ],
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
