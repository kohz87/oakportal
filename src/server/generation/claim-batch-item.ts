import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { newId } from "@/lib/ids/new-id";

// A claim older than this is treated as abandoned (the render process stopped), so the item can be tried again.
export const CLAIM_TIMEOUT_MS = 15 * 60 * 1000;

// Marks the item GENERATING. Returns false when another render holds a fresh claim.
export async function claimBatchItem(ctx: Ctx, batchId: string, itemId: string): Promise<boolean> {
  const staleBefore = new Date(Date.now() - CLAIM_TIMEOUT_MS);
  const result = await getScopedDb(ctx).documentGenerationBatchItem.updateMany({
    where: {
      id: itemId,
      batchId,
      OR: [{ status: { not: "GENERATING" } }, { generationClaimedAt: { lt: staleBefore } }],
    },
    data: { status: "GENERATING", generationAttemptId: newId(), generationClaimedAt: new Date() },
  });
  return result.count === 1;
}

