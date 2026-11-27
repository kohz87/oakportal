import { NotFoundError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { pipelineIdSchema } from "./schemas";

// One pipeline with every version (newest first) and the stages of each version in order.
export async function getPipeline(ctx: Ctx, input: unknown) {
  const { pipelineId } = parseOrThrow(pipelineIdSchema, input);
  await requirePermission(ctx, "pipelines", "read");
  const scoped = getScopedDb(ctx);
  const pipeline = await scoped.taskPipeline.findFirst({
    where: { id: pipelineId, deletedAt: null },
    select: { id: true, name: true, description: true, updatedAt: true },
  });
  if (!pipeline) throw new NotFoundError("Pipeline not found.");
  const versions = await scoped.taskPipelineVersion.findMany({
    where: { pipelineId },
    orderBy: { version: "desc" },
    select: { id: true, version: true, publishedAt: true, createdAt: true },
  });
  const versionIds = versions.map((version) => version.id);
  const stages = versionIds.length === 0 ? [] : await scoped.taskPipelineStage.findMany({
    where: { versionId: { in: versionIds } },
    orderBy: { position: "asc" },
    select: {
      id: true,
      versionId: true,
      name: true,
      description: true,
      position: true,
      actionType: true,
      icon: true,
      isRequired: true,
      limitDays: true,
      actionConfig: true,
    },
  });
  return {
    ...pipeline,
    versions: versions.map((version) => ({
      id: version.id,
      version: version.version,
      publishedAt: version.publishedAt,
      createdAt: version.createdAt,
      isDraft: version.publishedAt === null,
      stages: stages
        .filter((stage) => stage.versionId === version.id)
        .map((stage) => ({
          id: stage.id,
          name: stage.name,
          description: stage.description,
          position: stage.position,
          actionType: stage.actionType,
          icon: stage.icon,
          isRequired: stage.isRequired,
          limitDays: stage.limitDays,
          actionConfig: stage.actionConfig,
        })),
    })),
  };
}
