import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { rollupBatchStatus } from "./batch-status-rollup";

// Sets the batch status from its items' statuses.
export async function refreshBatchStatus(ctx: Ctx, batchId: string): Promise<void> {
  const db = getScopedDb(ctx);
  const items = await db.documentGenerationBatchItem.findMany({ where: { batchId }, select: { status: true } });
  await db.documentGenerationBatch.updateMany({
    where: { id: batchId },
    data: { status: rollupBatchStatus(items.map((item) => item.status)), revision: { increment: 1 } },
  });
}

