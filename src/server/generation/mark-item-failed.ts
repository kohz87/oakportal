import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { failureMessage } from "./failure-message";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

// Records a render failure on the item. Only the message is stored, never the stack. With an automation step's claim, a step no longer
// held leaves the item alone: another try may be drawing it now.
export async function markItemFailed(ctx: Ctx, batchId: string, itemId: string, err: unknown, claim?: StepClaim): Promise<void> {
  logUnexpectedError("Document generation failed for item " + itemId, err);
  try {
    await getScopedDb(ctx).$transaction(async (tx) => {
      if (claim) await holdStepClaim(tx, claim);
      await tx.documentGenerationBatchItem.updateMany({
        where: { id: itemId, batchId },
        data: { status: "FAILED", generationClaimedAt: null, lastError: { message: failureMessage(err) } },
      });
    });
  } catch (writeError) {
    if (!claim || !(writeError instanceof ConflictError)) throw writeError;
  }
}

