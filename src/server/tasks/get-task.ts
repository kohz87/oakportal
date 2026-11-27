import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadTaskRefs } from "./load-task-refs";
import { loadTaskStageRows } from "./load-task-stage-rows";
import { taskIdSchema } from "./schemas";
import { TASK_ROW_SELECT } from "./task-row-select";

// One task with its pipeline, company, owner and every stage (checklist and outcome included).
export async function getTask(ctx: Ctx, input: unknown) {
  const { taskId } = parseOrThrow(taskIdSchema, input);
  await requirePermission(ctx, "tasks", "read");
  const task = await getScopedDb(ctx).task.findFirst({
    where: { id: taskId, deletedAt: null },
    select: TASK_ROW_SELECT,
  });
  if (!task) throw new NotFoundError("Task not found.");
  const [refs, stages] = await Promise.all([loadTaskRefs(ctx, [task]), loadTaskStageRows(ctx, taskId)]);
  const info = refs.versionInfo.get(task.pipelineVersionId);
  return {
    task: {
      id: task.id,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
      deadlineOccurrenceId: task.deadlineOccurrenceId,
      failureReason: task.failureReason,
      failedAt: task.failedAt,
      snapshotLockedAt: task.snapshotLockedAt,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      company: task.companyId ? { id: task.companyId, name: refs.companyName.get(task.companyId) ?? "" } : null,
      owner: task.ownerId ? { id: task.ownerId, name: refs.ownerName.get(task.ownerId) ?? null } : null,
      pipeline: info
        ? { id: info.pipelineId, name: info.pipelineName, versionId: task.pipelineVersionId, version: info.version }
        : null,
    },
    stages,
  };
}
