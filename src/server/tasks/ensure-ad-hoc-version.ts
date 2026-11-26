import type { Ctx } from "@/lib/ctx/types";
import { AD_HOC_PIPELINE_NAME } from "@/server/pipelines/ad-hoc-pipeline-name";
import type { ScopedTx } from "@/server/pipelines/scoped-tx";

// Returns the published version of the hand-started pipeline, creating the pipeline and version when missing.
export async function ensureAdHocVersion(ctx: Ctx, tx: ScopedTx): Promise<string> {
  const existing = await tx.taskPipeline.findFirst({
    where: { name: AD_HOC_PIPELINE_NAME, deletedAt: null },
    select: { id: true },
  });
  const pipelineId = existing
    ? existing.id
    : (await tx.taskPipeline.create({
      data: { workspaceId: ctx.workspaceId, name: AD_HOC_PIPELINE_NAME, description: "Tasks started by hand, without a pipeline." },
      select: { id: true },
    })).id;
  const latest = await tx.taskPipelineVersion.findFirst({
    where: { pipelineId, publishedAt: { not: null } },
    orderBy: { version: "desc" },
    select: { id: true },
  });
  if (latest) return latest.id;
  const created = await tx.taskPipelineVersion.create({
    data: { workspaceId: ctx.workspaceId, pipelineId, version: 1, publishedAt: new Date() },
    select: { id: true },
  });
  return created.id;
}
