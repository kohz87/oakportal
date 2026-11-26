import type { getTask } from "@/server/tasks/get-task";

export type TaskDetail = Awaited<ReturnType<typeof getTask>>;
export type TaskDetailStage = TaskDetail["stages"][number];
