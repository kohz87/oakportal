import { ConfirmActionButton } from "../../../_shared/ConfirmActionButton";
import { cancelTaskAction } from "../../actions/cancel-task-action";
import { TASK_ACTION_LABEL } from "../_lib/task-action-label";

// "Cancel task": asks why first. The reason is kept in the task's history, and a cancelled task can be reopened.
export function CancelTaskButton({ taskId }: { taskId: string }) {
  return (
    <ConfirmActionButton
      label={TASK_ACTION_LABEL.cancel}
      action={cancelTaskAction}
      fields={{ taskId }}
      variant="danger"
      title="Cancel this task?"
      confirmLabel="Cancel task"
      cancelLabel="Keep task"
      danger
      reasonLabel="Why are you cancelling it?"
      inMoreMenu
    >
      <p>The work stops and the task shows as Cancelled. You can reopen it later from the task page.</p>
    </ConfirmActionButton>
  );
}
