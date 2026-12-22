import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { StepClaim } from "@/server/automations/run/hold-step-claim";
import { refreshBatchStatus } from "./refresh-batch-status";
import { renderBatchItem } from "./render-batch-item";
import { batchItemRefSchema } from "./schemas";
import { validateBatchItem } from "./validate-batch-item";

// Validates then renders one item, then refreshes the batch status. The UI calls this once per item, in order.
export async function generateBatchItem(ctx: Ctx, input: unknown, options: { claim?: StepClaim } = {}) {
  const { batchId } = parseOrThrow(batchItemRefSchema, input);
  const validation = await validateBatchItem(ctx, input);
  const rendered = await renderBatchItem(ctx, input, options);
  await refreshBatchStatus(ctx, batchId);
  return { ...rendered, validationStatus: validation.status };
}

