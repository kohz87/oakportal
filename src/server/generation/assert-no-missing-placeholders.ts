import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";

// A document whose batch item still lists missing placeholders cannot be finalised.
export async function assertNoMissingPlaceholders(ctx: Ctx, documentId: string): Promise<void> {
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({
    where: { generatedDocumentId: documentId },
    orderBy: { createdAt: "desc" },
    select: { validationDiagnostics: true },
  });
  const diagnostics = item?.validationDiagnostics;
  const missing =
    diagnostics && typeof diagnostics === "object" && !Array.isArray(diagnostics)
      ? (diagnostics as { missing?: unknown }).missing
      : null;
  if (Array.isArray(missing) && missing.length > 0) {
    throw new ConflictError("Some placeholders have no value yet (" + missing.length + "). Fill them in and generate again before finalising.");
  }
}
