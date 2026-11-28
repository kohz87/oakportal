import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { failureMessage } from "./failure-message";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

// Records a render failure on the item. Only the message is stored, never the stack.
export async function markItemFailed(ctx: Ctx, batchId: string, itemId: string, err: unknown): Promise<void> {
  logUnexpectedError("Document generation failed for item " + itemId, err);
  await getScopedDb(ctx).documentGenerationBatchItem.updateMany({
    where: { id: itemId, batchId },
    data: { status: "FAILED", generationClaimedAt: null, lastError: { message: failureMessage(err) } },
  });
}

