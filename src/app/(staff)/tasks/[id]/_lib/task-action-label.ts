import type { TaskAction } from "./allowed-task-actions";

// The button wording of each status change.
export const TASK_ACTION_LABEL: Record<TaskAction, string> = {
  pause: "Pause",
  resume: "Resume",
  cancel: "Cancel task",
  complete: "Complete task",
  waitClient: "Mark waiting on client",
  retry: "Retry",
  reopen: "Reopen task",
};
