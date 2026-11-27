import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { computePipelineHealth } from "./pipeline-health-math";
import { stageLimitKey } from "./stage-limit-key";
import { pipelineIdSchema } from "./schemas";

// Health of a pipeline across all its versions: open tasks, overdue tasks, and per-stage numbers. Stage time limits come
// from the latest published version (published versions never change, so the limit lives on that version's stages).
export async function getPipelineHealth(ctx: Ctx, input: unknown) {
  const { pipelineId } = parseOrThrow(pipelineIdSchema, input);
  await requirePermission(ctx, "pipelines", "read");
  const scoped = getScopedDb(ctx);
  const pipeline = await scoped.taskPipeline.findFirst({ where: { id: pipelineId, deletedAt: null }, select: { id: true } });
  if (!pipeline) throw new NotFoundError("Pipeline not found.");
  const versions = await scoped.taskPipelineVersion.findMany({ where: { pipelineId }, select: { id: true, version: true, publishedAt: true } });
  const live = versions.filter((version) => version.publishedAt !== null).sort((a, b) => b.version - a.version)[0];
  const liveStages = live
    ? await scoped.taskPipelineStage.findMany({ where: { versionId: live.id, limitDays: { not: null } }, select: { name: true, position: true, limitDays: true } })
    : [];
  const limits = new Map(liveStages.flatMap((stage) => (stage.limitDays === null ? [] : [[stageLimitKey(stage.position, stage.name), stage.limitDays] as const])));
  const tasks = versions.length === 0 ? [] : await scoped.task.findMany({
    where: { deletedAt: null, pipelineVersionId: { in: versions.map((version) => version.id) } },
    select: { id: true, status: true, dueDate: true },
  });
  const taskIds = tasks.map((task) => task.id);
  const stages = taskIds.length === 0 ? [] : await scoped.taskStage.findMany({
    where: { taskId: { in: taskIds } },
    select: { taskId: true, name: true, position: true, status: true, startedAt: true, completedAt: true },
  });
  return computePipelineHealth({ tasks, stages, now: new Date(), limits });
}
