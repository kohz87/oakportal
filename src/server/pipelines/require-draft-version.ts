import { ConflictError, NotFoundError } from "@/lib/errors";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Loads a version with its stages (in order). Published versions are immutable, so only drafts pass.
export async function requireDraftVersion(tx: ScopedTx, versionId: string) {
  const version = await tx.taskPipelineVersion.findFirst({
    where: { id: versionId },
    select: { id: true, pipelineId: true, version: true, publishedAt: true },
  });
  if (!version) throw new NotFoundError("Pipeline version not found.");
  if (version.publishedAt !== null) {
    throw new ConflictError("Published versions are immutable. Open a draft to change this pipeline.");
  }
  const stages = await tx.taskPipelineStage.findMany({
    where: { versionId },
    orderBy: { position: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      position: true,
      actionType: true,
      icon: true,
      isRequired: true,
      actionConfig: true,
    },
  });
  return { ...version, stages };
}
