import { FormActionButton } from "../../../_shared/FormActionButton";
import { setTaskStatusAction } from "../../actions/set-task-status-action";

export interface TaskFailureNoteProps {
  taskId: string;
  status: string;
  reason: string | null;
}

// The "Why it failed" row of a failed task, with Retry (mockup taskDrawer).
export function TaskFailureNote({ taskId, status, reason }: TaskFailureNoteProps) {
  if (status !== "FAILED") return null;
  return (
    <div className="li boxed fail-note">
      <span className="a">
        <b>Why it failed</b>
        <span>{reason ?? "No reason given"}</span>
      </span>
      <FormActionButton label="Retry" doneText="Task restarted" action={setTaskStatusAction} fields={{ taskId, action: "retry" }} />
    </div>
  );
}
