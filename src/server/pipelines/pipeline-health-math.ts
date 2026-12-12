import type { TaskStageStatus, TaskStatus } from "@/generated/prisma/client";
import { MS_PER_DAY } from "@/lib/time/format-constants";
import { pickCurrentStage } from "@/server/tasks/pick-current-stage";
import { stageLimitKey } from "./stage-limit-key";
import { toStoredDate } from "@/lib/deadlines/to-stored-date";

export type HealthTask = { id: string; status: TaskStatus; dueDate: Date | null };
export type HealthStage = {
  taskId: string;
  name: string;
  position: number;
  status: TaskStageStatus;
  startedAt: Date | null;
  completedAt: Date | null;
};
export type PipelineHealthStage = {
  name: string;
  position: number;
  openTasks: number;
  completedInWindow: number;
  averageDays: number | null;
  // The time limit set on this stage in the live version, and whether the average is over it.
  limitDays: number | null;
  overLimit: boolean;
};
export type PipelineHealth = { openTasks: number; overdueTasks: number; stages: PipelineHealthStage[] };

const CLOSED_TASK: readonly string[] = ["COMPLETED", "CANCELLED"];
const OPEN_STAGE: readonly string[] = ["NOT_STARTED", "WAITING", "IN_PROGRESS", "FAILED"];

// Counts open tasks per stage, and the average days a stage took (completed within the window).
// Stages are grouped by position and name, because task stages do not point back at pipeline stages.
export function computePipelineHealth(input: {
  tasks: readonly HealthTask[];
  stages: readonly HealthStage[];
  now: Date;
  windowDays?: number;
  // Stage time limits of the live version, keyed "position:name" (see stageLimitKey).
  limits?: ReadonlyMap<string, number>;
  // Every stage name and position that exists, so a stage with nothing to count still shows (when stages holds only the rows that matter).
  groups?: readonly { name: string; position: number }[];
}): PipelineHealth {
  const windowStart = input.now.getTime() - (input.windowDays ?? 90) * MS_PER_DAY;
  const today = toStoredDate(input.now).getTime();
  const open = new Map(input.tasks.filter((task) => !CLOSED_TASK.includes(task.status)).map((task) => [task.id, task]));
  const overdueTasks = [...open.values()].filter((task) => task.dueDate !== null && task.dueDate.getTime() < today).length;
  const groups = new Map<string, { name: string; position: number; taskIds: Set<string>; durations: number[] }>();
  // A task counts once, at its current stage (the first one still open), as on the task board.
  const byTask = new Map<string, { position: number; name: string; status: TaskStageStatus }[]>();
  for (const stage of input.stages) {
    if (!open.has(stage.taskId)) continue;
    byTask.set(stage.taskId, [...(byTask.get(stage.taskId) ?? []), stage]);
  }
  const current = new Map<string, { position: number; name: string }>();
  for (const [taskId, list] of byTask) {
    const pick = pickCurrentStage(list);
    if (pick && OPEN_STAGE.includes(pick.status)) current.set(taskId, pick);
  }
  for (const stage of [...(input.groups ?? []).map((g) => ({ ...g, taskId: "", status: "SKIPPED" as TaskStageStatus, startedAt: null, completedAt: null })), ...input.stages]) {
    const key = stageLimitKey(stage.position, stage.name);
    let group = groups.get(key);
    if (!group) {
      group = { name: stage.name, position: stage.position, taskIds: new Set<string>(), durations: [] };
      groups.set(key, group);
    }
    const now = current.get(stage.taskId);
    if (now && now.position === stage.position && now.name === stage.name) group.taskIds.add(stage.taskId);
    const { startedAt, completedAt } = stage;
    if (stage.status === "COMPLETED" && startedAt && completedAt && completedAt.getTime() >= windowStart) {
      group.durations.push((completedAt.getTime() - startedAt.getTime()) / MS_PER_DAY);
    }
  }
  const stages = [...groups.values()]
    .sort((a, b) => a.position - b.position)
    .map((group) => {
      const averageDays = group.durations.length === 0
        ? null
        : Math.round((group.durations.reduce((sum, value) => sum + value, 0) / group.durations.length) * 10) / 10;
      const limitDays = input.limits?.get(stageLimitKey(group.position, group.name)) ?? null;
      return {
        name: group.name,
        position: group.position,
        openTasks: group.taskIds.size,
        completedInWindow: group.durations.length,
        averageDays,
        limitDays,
        overLimit: limitDays !== null && averageDays !== null && averageDays > limitDays,
      };
    });
  return { openTasks: open.size, overdueTasks, stages };
}
