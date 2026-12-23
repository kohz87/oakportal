import type { ScopedTx } from "@/lib/db/scoped-types";

// After a content save: records which placeholders are still unfilled on the document's latest batch item, the same
// place assertNoMissingPlaceholders reads. An empty list clears the "missing placeholders" block on finalise.
// Documents with no batch item (nothing to clear) are left alone. notes: other notes to replace, such as the details left blank (blank); those not given are kept.
export async function refreshMissingPlaceholders(
  tx: ScopedTx,
  documentId: string,
  missing: readonly string[],
  notes: { blank?: string[]; placeholderText?: Record<string, string[]> } = {},
): Promise<void> {
  const item = await tx.documentGenerationBatchItem.findFirst({
    where: { generatedDocumentId: documentId },
    orderBy: { createdAt: "desc" },
    select: { id: true, validationDiagnostics: true },
  });
  if (!item) return;
  const diagnostics = item.validationDiagnostics;
  const kept = diagnostics && typeof diagnostics === "object" && !Array.isArray(diagnostics) ? diagnostics : {};
  await tx.documentGenerationBatchItem.updateMany({
    where: { id: item.id },
    data: { validationDiagnostics: { ...kept, missing: [...missing], ...notes } },
  });
}
