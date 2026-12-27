import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The items of one generation batch, in their order. Reads only.
export async function readBatchItems(ctx: Ctx, batchId: string) {
  return getScopedDb(ctx).documentGenerationBatchItem.findMany({
    where: { batchId },
    orderBy: { displayOrder: "asc" },
    select: { id: true, status: true, templateId: true, generatedDocumentId: true },
  });
}
