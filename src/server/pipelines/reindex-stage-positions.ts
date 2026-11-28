import type { ScopedTx } from "@/lib/db/scoped-types";

// Sets positions 1..n in the given order. Two passes keep the unique (versionId, position) index from clashing.
export async function reindexStagePositions(tx: ScopedTx, orderedIds: string[]) {
  for (const [index, id] of orderedIds.entries()) {
    await tx.taskPipelineStage.update({ where: { id }, data: { position: 100000 + index } });
  }
  for (const [index, id] of orderedIds.entries()) {
    await tx.taskPipelineStage.update({ where: { id }, data: { position: index + 1 } });
  }
}
