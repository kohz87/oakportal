import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Takes away a batch none of whose documents was made or touched yet, with its empty drafts. False when there is something in it, and then nothing changes.
export async function setAsideBatch(ctx: Ctx, batchId: string): Promise<boolean> {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const now = new Date();
    const untouched = await tx.documentGenerationBatch.updateMany({ where: { id: batchId, deletedAt: null, items: { every: { status: "NOT_STARTED", generatedDocument: { status: "DRAFT", revision: 0 } } } }, data: { deletedAt: now } });
    if (untouched.count === 0) return false;
    const items = await tx.documentGenerationBatchItem.findMany({ where: { batchId }, select: { generatedDocumentId: true } });
    // Nobody wrote in them, so they are not put in the recycle bin.
    await tx.generatedDocument.updateMany({ where: { id: { in: items.map((item) => item.generatedDocumentId) }, deletedAt: null }, data: { deletedAt: now, discardedBySystem: true } });
    return true;
  });
}
