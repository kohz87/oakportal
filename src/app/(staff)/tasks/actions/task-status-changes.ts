import { completeTask } from "@/server/tasks/complete-task";
import { markTaskWaiting } from "@/server/tasks/mark-task-waiting";
import { pauseTask } from "@/server/tasks/pause-task";
import { reopenTask } from "@/server/tasks/reopen-task";
import { resumeTask } from "@/server/tasks/resume-task";
import { retryTask } from "@/server/tasks/retry-task";

// Cancel is not here: it needs a reason, so it has its own action (cancel-task-action.ts).
export const STATUS_CHANGES = {
  pause: pauseTask,
  resume: resumeTask,
  complete: completeTask,
  waitClient: markTaskWaiting,
  retry: retryTask,
  reopen: reopenTask,
} as const;

export type StatusChange = keyof typeof STATUS_CHANGES;
