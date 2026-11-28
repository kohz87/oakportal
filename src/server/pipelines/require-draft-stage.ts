import { NotFoundError } from "@/lib/errors";
import { requireDraftVersion } from "./require-draft-version";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Loads a stage and its version, which must be a draft.
export async function requireDraftStage(tx: ScopedTx, stageId: string) {
  const stage = await tx.taskPipelineStage.findFirst({
    where: { id: stageId },
    select: {
      id: true,
      versionId: true,
      name: true,
      description: true,
      position: true,
      actionType: true,
      icon: true,
      isRequired: true,
      actionConfig: true,
    },
  });
  if (!stage) throw new NotFoundError("Stage not found.");
  const version = await requireDraftVersion(tx, stage.versionId);
  return { stage, version };
}
