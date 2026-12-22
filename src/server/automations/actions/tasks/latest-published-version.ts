import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The id of a live pipeline's newest published version, or null when the pipeline is gone or has never been published. Only a published
// version can start a task.
export async function latestPublishedVersionId(ctx: Ctx, pipelineId: string): Promise<string | null> {
  const scoped = getScopedDb(ctx);
  const pipeline = await scoped.taskPipeline.findFirst({ where: { id: pipelineId, deletedAt: null }, select: { id: true } });
  if (!pipeline) return null;
  const version = await scoped.taskPipelineVersion.findFirst({
    where: { pipelineId, publishedAt: { not: null } },
    orderBy: { version: "desc" },
    select: { id: true },
  });
  return version?.id ?? null;
}
