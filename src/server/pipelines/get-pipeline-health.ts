import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { computePipelineHealth } from "./pipeline-health-math";
import { pipelineIdSchema } from "./schemas";

// Health of a pipeline across all its versions: open tasks, overdue tasks, and per-stage numbers.
export async function getPipelineHealth(ctx: Ctx, input: unknown) {
  const { pipelineId } = parseOrThrow(pipelineIdSchema, input);
  await requirePermission(ctx, "pipelines", "read");
  const scoped = getScopedDb(ctx);
  const pipeline = await scoped.taskPipeline.findFirst({ where: { id: pipelineId, deletedAt: null }, select: { id: true } });
  if (!pipeline) throw new NotFoundError("Pipeline not found.");
  const versions = await scoped.taskPipelineVersion.findMany({ where: { pipelineId }, select: { id: true } });
  const tasks = versions.length === 0 ? [] : await scoped.task.findMany({
    where: { deletedAt: null, pipelineVersionId: { in: versions.map((version) => version.id) } },
    select: { id: true, status: true, dueDate: true },
  });
  const taskIds = tasks.map((task) => task.id);
  const stages = taskIds.length === 0 ? [] : await scoped.taskStage.findMany({
    where: { taskId: { in: taskIds } },
    select: { taskId: true, name: true, position: true, status: true, startedAt: true, completedAt: true },
  });
  return computePipelineHealth({ tasks, stages, now: new Date() });
}
