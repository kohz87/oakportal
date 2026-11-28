import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { MS_PER_DAY } from "@/lib/time/format-constants";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { computePipelineHealth } from "./pipeline-health-math";
import { stageLimitKey } from "./stage-limit-key";
import { pipelineIdSchema } from "./schemas";

const WINDOW_DAYS = 90;

// Health of a pipeline across all its versions: open tasks, overdue tasks, and per-stage numbers. Stage time limits come
// from the latest published version (published versions never change, so the limit lives on that version's stages).
// The database does the narrowing: only open tasks, their open stages, the stages finished inside the window and the
// distinct stage names are read, never every stage of every finished task.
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
  if (versions.length === 0) return computePipelineHealth({ tasks: [], stages: [], now: new Date(), limits });
  const now = new Date();
  const windowStart = new Date(now.getTime() - WINDOW_DAYS * MS_PER_DAY);
  const ofPipeline = { deletedAt: null, pipelineVersionId: { in: versions.map((version) => version.id) } };
  const [tasks, groups, openStages, doneStages] = await Promise.all([
    scoped.task.findMany({ where: { ...ofPipeline, status: { notIn: ["COMPLETED", "CANCELLED"] } }, select: { id: true, status: true, dueDate: true } }),
    scoped.taskStage.groupBy({ by: ["name", "position"], where: { task: ofPipeline } }),
    scoped.taskStage.findMany({
      where: { task: { ...ofPipeline, status: { notIn: ["COMPLETED", "CANCELLED"] } }, status: { in: ["NOT_STARTED", "WAITING", "IN_PROGRESS", "FAILED"] } },
      select: { taskId: true, name: true, position: true, status: true, startedAt: true, completedAt: true },
    }),
    scoped.taskStage.findMany({
      where: { task: ofPipeline, status: "COMPLETED", startedAt: { not: null }, completedAt: { gte: windowStart } },
      select: { taskId: true, name: true, position: true, status: true, startedAt: true, completedAt: true },
    }),
  ]);
  return computePipelineHealth({ tasks, stages: [...openStages, ...doneStages], groups, now, limits });
}
