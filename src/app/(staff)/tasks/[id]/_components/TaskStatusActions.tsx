import { FormActionButton } from "../../../_shared/FormActionButton";
import { setTaskStatusAction } from "../../actions/set-task-status-action";
import { allowedTaskActions, type TaskAction } from "../_lib/allowed-task-actions";

const LABEL: Record<TaskAction, string> = {
  pause: "Pause",
  resume: "Resume",
  cancel: "Cancel task",
  complete: "Complete task",
};

const VARIANT: Record<TaskAction, "default" | "primary" | "danger"> = {
  pause: "default",
  resume: "default",
  cancel: "danger",
  complete: "primary",
};

export interface TaskStatusActionsProps {
  taskId: string;
  status: string;
}

// The status buttons a task in this state can use.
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
    </>
  );
}
