import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { AD_HOC_PIPELINE_NAME } from "./ad-hoc-pipeline-name";
import { PIPELINE_ARCHIVED_REASON } from "./archive-marker";
import { pipelineListSchema } from "./schemas";
import { escapeLike } from "@/lib/db/escape-like";

// Lists live pipelines (or, with archived, the archived ones) with their live (latest published) version and whether a draft is open.
export async function listPipelines(ctx: Ctx, input?: unknown) {
  const args = parseOrThrow(pipelineListSchema, input ?? {});
  await requirePermission(ctx, "pipelines", "read");
  const scoped = getScopedDb(ctx);
  const search = args.search;
  const pipelines = await scoped.taskPipeline.findMany({
    where: {
      ...(args.archived ? { deletedAt: { not: null }, deletedReason: PIPELINE_ARCHIVED_REASON } : { deletedAt: null }),
      AND: [{ name: { not: AD_HOC_PIPELINE_NAME } }, ...(search ? [{ name: { contains: escapeLike(search), mode: "insensitive" as const } }] : [])],
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, description: true, createdAt: true, updatedAt: true },
  });
  const ids = pipelines.map((pipeline) => pipeline.id);
  const versions = ids.length === 0 ? [] : await scoped.taskPipelineVersion.findMany({
    where: { pipelineId: { in: ids } },
    orderBy: { version: "desc" },
    select: { id: true, pipelineId: true, version: true, publishedAt: true },
  });
  const liveIds = versions.filter((version) => version.publishedAt !== null).map((version) => version.id);
  const stageRows = liveIds.length === 0 ? [] : await scoped.taskPipelineStage.findMany({
    where: { versionId: { in: liveIds } },
    select: { versionId: true },
  });
  return pipelines.map((pipeline) => {
    const own = versions.filter((version) => version.pipelineId === pipeline.id);
    const live = own.find((version) => version.publishedAt !== null) ?? null;
    const draft = own.find((version) => version.publishedAt === null) ?? null;
    return {
      id: pipeline.id,
      name: pipeline.name,
      description: pipeline.description,
      createdAt: pipeline.createdAt,
      updatedAt: pipeline.updatedAt,
      liveVersion: live
        ? {
          id: live.id,
          version: live.version,
          publishedAt: live.publishedAt,
          stageCount: stageRows.filter((row) => row.versionId === live.id).length,
        }
        : null,
      draftVersionId: draft ? draft.id : null,
    };
  });
}
