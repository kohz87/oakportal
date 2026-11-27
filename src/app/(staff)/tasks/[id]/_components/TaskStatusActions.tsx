import { FormActionButton } from "../../../_shared/FormActionButton";
import { setTaskStatusAction } from "../../actions/set-task-status-action";
import { allowedTaskActions, type TaskAction } from "../_lib/allowed-task-actions";
import { canMarkFailed } from "../_lib/can-mark-failed";
import { MarkFailedForm } from "./MarkFailedForm";

const LABEL: Record<TaskAction, string> = {
  pause: "Pause",
  resume: "Resume",
  cancel: "Cancel task",
  complete: "Complete task",
  waitClient: "Mark waiting on client",
  retry: "Retry",
};

const VARIANT: Record<TaskAction, "default" | "primary" | "danger"> = {
  pause: "default",
  resume: "default",
  cancel: "danger",
  complete: "primary",
  waitClient: "default",
  retry: "primary",
};

export interface TaskStatusActionsProps {
  taskId: string;
  status: string;
}

// The status buttons a task in this state can use, and the Mark failed form while it is open.
export function TaskStatusActions({ taskId, status }: TaskStatusActionsProps) {
  return (
    <>
      {allowedTaskActions(status).map((action) => (
        <FormActionButton
          key={action}
          label={LABEL[action]}
          action={setTaskStatusAction}
          fields={{ taskId, action }}
          variant={VARIANT[action]}
        />
      ))}
      {canMarkFailed(status) ? <MarkFailedForm taskId={taskId} /> : null}
    </>
  );
}
