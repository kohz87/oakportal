import type { ScopedTx } from "@/server/pipelines/scoped-tx";

// After a content save: records which placeholders are still unfilled on the document's latest batch item, the same
// place assertNoMissingPlaceholders reads. An empty list clears the "missing placeholders" block on finalise.
// Documents with no batch item (nothing to clear) are left alone.
export async function refreshMissingPlaceholders(
  tx: ScopedTx,
  documentId: string,
  missing: readonly string[],
): Promise<void> {
  const item = await tx.documentGenerationBatchItem.findFirst({
    where: { generatedDocumentId: documentId },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!item) return;
  await tx.documentGenerationBatchItem.updateMany({
    where: { id: item.id },
    data: { validationDiagnostics: { missing: [...missing] } },
  });
}
