import { ButtonLink } from "@/components/ui";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ConfirmActionButton } from "../../_shared/ConfirmActionButton";
import { FormActionButton } from "../../_shared/FormActionButton";
import { completeTaskStageAction } from "../actions/complete-task-stage-action";
import { setTaskStatusAction } from "../actions/set-task-status-action";
import { allowedTaskActions } from "../[id]/_lib/allowed-task-actions";
import { canMarkFailed } from "../[id]/_lib/can-mark-failed";
import { outcomeForActionType } from "../[id]/_lib/outcome-for-action-type";
import { TASK_ACTION_LABEL } from "../[id]/_lib/task-action-label";
import { TASK_ACTION_DONE_TEXT } from "../[id]/_lib/task-action-done-text";
import type { TaskDetailStage } from "../[id]/_lib/task-detail-types";
import { CompleteStageNotes } from "../[id]/_components/CompleteStageNotes";
import { untickedLabels } from "../[id]/_lib/unticked-labels";
import { CancelTaskButton } from "../[id]/_components/CancelTaskButton";
import { MarkFailedForm } from "../[id]/_components/MarkFailedForm";
import { TaskMoreMenu } from "./TaskMoreMenu";

export interface TaskDrawerActionsProps {
  taskId: string;
  status: string;
  current: TaskDetailStage | null;
  /** True when finishing the current stage finishes the task (see isLastRequiredStage). */
  isLast: boolean;
}

// The drawer's action row (mockup): one primary action, Mark waiting on client and Hand to Score. Pause, Cancel, Mark failed
// and the full page sit under More. A stage that needs an outcome is completed on the full page, which asks for it.
export function TaskDrawerActions({ taskId, status, current, isLast }: TaskDrawerActionsProps) {
  const actions = allowedTaskActions(status);
  const working = status === "NOT_STARTED" || status === "IN_PROGRESS";
  const resume = actions.includes("resume");
  const unticked = current ? untickedLabels(current.checklistItems) : [];
  const completeLabel = isLast ? "Complete task" : "Complete this stage";
  // An approval is decided on the full page, which has the approver's buttons and note.
  const needsOutcome = current !== null && (outcomeForActionType(current.actionType) !== null || current.actionType === "APPROVAL");
  return (
    <div className="acts drawer-acts">
      {working && current ? (
        needsOutcome ? (
          <ButtonLink variant="primary" href={"/tasks/" + taskId}>
            {completeLabel}
          </ButtonLink>
        ) : unticked.length > 0 || isLast ? (
          <ConfirmActionButton
            label={completeLabel}
            action={completeTaskStageAction}
            fields={{ stageId: current.id }}
            variant="primary"
            title={isLast ? "Complete this stage and the task?" : "Complete this stage?"}
            confirmLabel={isLast ? "Complete task" : "Complete stage"}
          >
            <CompleteStageNotes unticked={unticked} isLast={isLast} />
          </ConfirmActionButton>
        ) : (
          <FormActionButton label={completeLabel} action={completeTaskStageAction} fields={{ stageId: current.id }} variant="primary" doneText="Stage completed" />
        )
      ) : null}
      {resume ? (
        <FormActionButton label={TASK_ACTION_LABEL.resume} action={setTaskStatusAction} fields={{ taskId, action: "resume" }} doneText={TASK_ACTION_DONE_TEXT.resume} variant="primary" />
      ) : null}
      {actions.includes("reopen") ? (
        <FormActionButton label={TASK_ACTION_LABEL.reopen} action={setTaskStatusAction} fields={{ taskId, action: "reopen" }} doneText={TASK_ACTION_DONE_TEXT.reopen} variant="primary" />
      ) : null}
      {actions.includes("waitClient") ? (
        <FormActionButton label={TASK_ACTION_LABEL.waitClient} action={setTaskStatusAction} fields={{ taskId, action: "waitClient" }} doneText={TASK_ACTION_DONE_TEXT.waitClient} />
      ) : null}
      <HandToScoreSlot kind="PIPELINE_STEP" resource="tasks" resourceId={taskId} />
      <TaskMoreMenu>
        {actions.includes("pause") ? (
          <FormActionButton label={TASK_ACTION_LABEL.pause} action={setTaskStatusAction} fields={{ taskId, action: "pause" }} doneText={TASK_ACTION_DONE_TEXT.pause} />
        ) : null}
        {actions.includes("cancel") ? <CancelTaskButton taskId={taskId} /> : null}
        {canMarkFailed(status) ? <MarkFailedForm taskId={taskId} /> : null}
        <ButtonLink href={"/tasks/" + taskId}>Open full page</ButtonLink>
      </TaskMoreMenu>
    </div>
  );
}
