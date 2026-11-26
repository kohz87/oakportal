import type { PrismaClient } from "../../../src/generated/prisma/client";

// The id of the newest published version of a pipeline, found by name, or null.
export async function findLatestPublishedVersionId(db: PrismaClient, workspaceId: string, pipelineName: string): Promise<string | null> {
  const version = await db.taskPipelineVersion.findFirst({
    where: { workspaceId, publishedAt: { not: null }, pipeline: { name: pipelineName, deletedAt: null } },
    orderBy: { version: "desc" },
    select: { id: true },
  });
  return version ? version.id : null;
}
