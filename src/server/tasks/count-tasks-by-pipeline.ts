import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildTaskWhere } from "./build-task-where";
import { listTasksSchema } from "./schemas";

const countByPipelineSchema = listTasksSchema.omit({ pipelineId: true, page: true, limit: true, sort: true });

export type PipelineTaskCount = { pipelineId: string; name: string; open: number; total: number };

// For the task board chips: every pipeline that has a task matching the filters (all pages, any pipeline), with how many
// of those tasks are open (not completed or cancelled) and how many there are in all. Most open first, then by name.
export async function countTasksByPipeline(ctx: Ctx, input?: unknown): Promise<PipelineTaskCount[]> {
  const args = parseOrThrow(countByPipelineSchema, input ?? {});
  await requirePermission(ctx, "tasks", "read");
  const scoped = getScopedDb(ctx);
  const groups = await scoped.task.groupBy({
    by: ["pipelineVersionId", "status"],
    where: buildTaskWhere(args, new Date(), ctx.userId),
    _count: { _all: true },
  });
  const versionIds = [...new Set(groups.map((group) => group.pipelineVersionId))];
  const versions = versionIds.length === 0 ? [] : await scoped.taskPipelineVersion.findMany({
    where: { id: { in: versionIds } },
    select: { id: true, pipelineId: true },
  });
  const pipelineIds = [...new Set(versions.map((version) => version.pipelineId))];
  const pipelines = pipelineIds.length === 0 ? [] : await scoped.taskPipeline.findMany({ where: { id: { in: pipelineIds } }, select: { id: true, name: true } });
  const nameOf = new Map(pipelines.map((pipeline) => [pipeline.id, pipeline.name]));
  const byVersion = new Map(versions.map((version) => [version.id, version]));
  const byPipeline = new Map<string, PipelineTaskCount>();
  for (const group of groups) {
    const version = byVersion.get(group.pipelineVersionId);
    if (!version) continue;
    const entry = byPipeline.get(version.pipelineId) ?? { pipelineId: version.pipelineId, name: nameOf.get(version.pipelineId) ?? "—", open: 0, total: 0 };
    const count = group._count._all;
    entry.total += count;
    if (group.status !== "COMPLETED" && group.status !== "CANCELLED") entry.open += count;
    byPipeline.set(version.pipelineId, entry);
  }
  return [...byPipeline.values()].sort((a, b) => b.open - a.open || a.name.localeCompare(b.name));
}
