"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { startGenerationBatch, type StartedBatchItem } from "@/server/generation/start-generation-batch";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

export interface StartBatchInput {
  templateIds: string[];
  companyIds: string[];
  masterValues: Record<string, string>;
}

// Creates the batch and its draft documents. The wizard then renders each item with generateBatchItemAction.
export async function startGenerationBatchAction(
  input: StartBatchInput,
): Promise<ActionResult<{ batchId: string; items: StartedBatchItem[] }>> {
  try {
    const ctx = await requireCtx();
    const started = await startGenerationBatch(ctx, input);
    revalidatePath("/documents/generated");
    return { ok: true, batchId: started.batchId, items: started.items };
  } catch (err) {
    return mapActionError(err);
  }
}

