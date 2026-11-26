import { cancelTask } from "@/server/tasks/cancel-task";
import { completeTask } from "@/server/tasks/complete-task";
import { pauseTask } from "@/server/tasks/pause-task";
import { resumeTask } from "@/server/tasks/resume-task";

export const STATUS_CHANGES = {
  pause: pauseTask,
  resume: resumeTask,
  cancel: cancelTask,
  complete: completeTask,
} as const;

export type StatusChange = keyof typeof STATUS_CHANGES;
