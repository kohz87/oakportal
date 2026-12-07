import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { MS_PER_DAY } from "@/lib/time/format-constants";
import { computePipelineHealth, type PipelineHealth } from "./pipeline-health-math";
import { stageLimitKey } from "./stage-limit-key";

const WINDOW_DAYS = 90;
const CLOSED = ["COMPLETED", "CANCELLED"] as const;
const OPEN_STAGE = ["NOT_STARTED", "WAITING", "IN_PROGRESS", "FAILED"] as const;

// Health of many pipelines at once (docs/PERFORMANCE.md): open tasks, overdue tasks and per-stage numbers of each, across
// all its versions. Stage time limits come from the latest published version. One query each for versions, limits, open
// tasks, open stages and recently finished stages, however many pipelines there are; only the stage names (which cannot
// be grouped across pipelines) take one small query per pipeline. Throws NotFoundError when an id is not a live pipeline.
export async function getPipelinesHealth(ctx: Ctx, pipelineIds: readonly string[]): Promise<Map<string, PipelineHealth>> {
  await requirePermission(ctx, "pipelines", "read");
  const result = new Map<string, PipelineHealth>();
  const ids = [...new Set(pipelineIds)];
  if (ids.length === 0) return result;
  const scoped = getScopedDb(ctx);
  const found = await scoped.taskPipeline.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true } });
  if (found.length !== ids.length) throw new NotFoundError("Pipeline not found.");
  const versions = await scoped.taskPipelineVersion.findMany({
    where: { pipelineId: { in: ids } },
    select: { id: true, pipelineId: true, version: true, publishedAt: true },
  });
  const versionsOf = (pipelineId: string) => versions.filter((version) => version.pipelineId === pipelineId);
  const liveOf = new Map(ids.map((id) => [id, versionsOf(id).filter((v) => v.publishedAt !== null).sort((a, b) => b.version - a.version)[0]]));
  const liveIds = [...liveOf.values()].flatMap((live) => (live ? [live.id] : []));
  const liveStages = liveIds.length === 0 ? [] : await scoped.taskPipelineStage.findMany({
    where: { versionId: { in: liveIds }, limitDays: { not: null } },
    select: { versionId: true, name: true, position: true, limitDays: true },
  });
  const limitsOf = (pipelineId: string) => {
    const liveId = liveOf.get(pipelineId)?.id;
    return new Map(liveStages.flatMap((s) => (s.versionId !== liveId || s.limitDays === null ? [] : [[stageLimitKey(s.position, s.name), s.limitDays] as const])));
  };
  const now = new Date();
  const withVersions = ids.filter((id) => versionsOf(id).length > 0);
  for (const id of ids) if (!withVersions.includes(id)) result.set(id, computePipelineHealth({ tasks: [], stages: [], now, limits: limitsOf(id) }));
  if (withVersions.length === 0) return result;

  const pipelineOfVersion = new Map(versions.map((version) => [version.id, version.pipelineId]));
  const ofPipelines = { deletedAt: null, pipelineVersionId: { in: versions.map((version) => version.id) } };
  const windowStart = new Date(now.getTime() - WINDOW_DAYS * MS_PER_DAY);
  const stageSelect = { taskId: true, name: true, position: true, status: true, startedAt: true, completedAt: true } as const;
  const [tasks, openStages, doneStages, groupsPerPipeline] = await Promise.all([
    scoped.task.findMany({ where: { ...ofPipelines, status: { notIn: [...CLOSED] } }, select: { id: true, status: true, dueDate: true, pipelineVersionId: true } }),
    scoped.taskStage.findMany({
      where: { task: { ...ofPipelines, status: { notIn: [...CLOSED] } }, status: { in: [...OPEN_STAGE] } },
      select: stageSelect,
    }),
    scoped.taskStage.findMany({
      where: { task: ofPipelines, status: "COMPLETED", startedAt: { not: null }, completedAt: { gte: windowStart } },
      select: stageSelect,
    }),
    Promise.all(withVersions.map((id) => scoped.taskStage.groupBy({
      by: ["name", "position"],
      where: { task: { deletedAt: null, pipelineVersionId: { in: versionsOf(id).map((version) => version.id) } } },
    }))),
  ]);
  // A stage row does not say which pipeline it belongs to (relations are not readable here): its task does. Open stages
  // belong to open tasks, already read; finished stages may belong to finished tasks, which one more query looks up.
  const pipelineOfTask = new Map(tasks.map((task) => [task.id, pipelineOfVersion.get(task.pipelineVersionId)]));
  const unknownTaskIds = [...new Set(doneStages.map((stage) => stage.taskId))].filter((taskId) => !pipelineOfTask.has(taskId));
  const finishedTasks = unknownTaskIds.length === 0 ? [] : await scoped.task.findMany({ where: { id: { in: unknownTaskIds } }, select: { id: true, pipelineVersionId: true } });
  for (const task of finishedTasks) pipelineOfTask.set(task.id, pipelineOfVersion.get(task.pipelineVersionId));
  withVersions.forEach((id, index) => {
    result.set(id, computePipelineHealth({
      tasks: tasks.filter((task) => pipelineOfVersion.get(task.pipelineVersionId) === id),
      stages: [...openStages, ...doneStages].filter((stage) => pipelineOfTask.get(stage.taskId) === id),
      groups: groupsPerPipeline[index],
      now,
      limits: limitsOf(id),
    }));
  });
  return result;
}
