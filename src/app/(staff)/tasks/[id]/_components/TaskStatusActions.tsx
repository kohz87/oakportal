import { FormActionButton } from "../../../_shared/FormActionButton";
import { setTaskStatusAction } from "../../actions/set-task-status-action";
import { TaskMoreMenu } from "../../_components/TaskMoreMenu";
import { allowedTaskActions, type TaskAction } from "../_lib/allowed-task-actions";
import { canMarkFailed } from "../_lib/can-mark-failed";
import { TASK_ACTION_DONE_TEXT } from "../_lib/task-action-done-text";
import { TASK_ACTION_LABEL } from "../_lib/task-action-label";
import { CancelTaskButton } from "./CancelTaskButton";
import { MarkFailedForm } from "./MarkFailedForm";

const VARIANT: Record<TaskAction, "default" | "primary" | "danger"> = {
  pause: "default",
  resume: "default",
  cancel: "danger",
  complete: "primary",
  waitClient: "default",
  retry: "primary",
  reopen: "primary",
};

export interface TaskStatusActionsProps {
  taskId: string;
  status: string;
}

// The status buttons a task in this state can use. Cancel task and Mark failed sit under More (each asks first), so they are
// not hit by mistake next to Complete task.
export function TaskStatusActions({ taskId, status }: TaskStatusActionsProps) {
  const actions = allowedTaskActions(status);
  const canCancel = actions.includes("cancel");
  const failable = canMarkFailed(status);
  return (
    <>
      {actions
        .filter((action) => action !== "cancel")
        .map((action) => (
          <FormActionButton
            key={action}
            label={TASK_ACTION_LABEL[action]}
            action={setTaskStatusAction}
            fields={{ taskId, action }}
            variant={VARIANT[action]}
            doneText={TASK_ACTION_DONE_TEXT[action]}
          />
        ))}
      {canCancel || failable ? (
        <TaskMoreMenu>
          {canCancel ? <CancelTaskButton taskId={taskId} /> : null}
          {failable ? <MarkFailedForm taskId={taskId} /> : null}
        </TaskMoreMenu>
      ) : null}
    </>
  );
}
