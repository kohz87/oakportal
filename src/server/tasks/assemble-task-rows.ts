import type { TaskPriority, TaskStatus } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadTaskRefs, type TaskRefInput } from "./load-task-refs";
import { pickCurrentStage } from "./pick-current-stage";

export type TaskRowSource = TaskRefInput & {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | null;
  deadlineOccurrenceId?: string | null;
  failureReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// Builds list rows: the task, its company and owner names, its pipeline, and its current stage.
export async function assembleTaskRows(ctx: Ctx, tasks: readonly TaskRowSource[]) {
  if (tasks.length === 0) return [];
  const scoped = getScopedDb(ctx);
  const [stages, refs] = await Promise.all([
    scoped.taskStage.findMany({
      where: { taskId: { in: tasks.map((task) => task.id) } },
      select: { id: true, taskId: true, name: true, position: true, status: true, actionType: true },
    }),
    loadTaskRefs(ctx, tasks),
  ]);
  return tasks.map((task) => {
    const own = stages.filter((stage) => stage.taskId === task.id);
    const current = pickCurrentStage(own);
    const info = refs.versionInfo.get(task.pipelineVersionId);
    return {
      id: task.id,
      title: task.title,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
      deadlineOccurrenceId: task.deadlineOccurrenceId ?? null,
      failureReason: task.failureReason ?? null,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      company: task.companyId ? { id: task.companyId, name: refs.companyName.get(task.companyId) ?? "" } : null,
      owner: task.ownerId ? { id: task.ownerId, name: refs.ownerName.get(task.ownerId) ?? null } : null,
      pipeline: info
        ? { id: info.pipelineId, name: info.pipelineName, versionId: task.pipelineVersionId, version: info.version }
        : null,
      currentStage: current
        ? { id: current.id, name: current.name, position: current.position, status: current.status, actionType: current.actionType }
        : null,
      stageCount: own.length,
    };
  });
}
