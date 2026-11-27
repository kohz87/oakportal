import { cancelTask } from "@/server/tasks/cancel-task";
import { completeTask } from "@/server/tasks/complete-task";
import { markTaskWaiting } from "@/server/tasks/mark-task-waiting";
import { pauseTask } from "@/server/tasks/pause-task";
import { resumeTask } from "@/server/tasks/resume-task";
import { retryTask } from "@/server/tasks/retry-task";

export const STATUS_CHANGES = {
  pause: pauseTask,
  resume: resumeTask,
  cancel: cancelTask,
  complete: completeTask,
  waitClient: markTaskWaiting,
  retry: retryTask,
} as const;

export type StatusChange = keyof typeof STATUS_CHANGES;
