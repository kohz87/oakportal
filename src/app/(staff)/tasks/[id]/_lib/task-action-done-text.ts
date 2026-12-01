import type { TaskAction } from "./allowed-task-actions";

// The toast shown once each status change has worked.
export const TASK_ACTION_DONE_TEXT: Record<TaskAction, string> = {
  pause: "Task paused",
  resume: "Task resumed",
  cancel: "Task cancelled",
  complete: "Task completed",
  waitClient: "Marked as waiting on the client",
  retry: "Task restarted",
  reopen: "Task reopened",
};
