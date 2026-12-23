"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { hideContactKeys } from "@/server/generation/sources/hide-contact-keys";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

export interface GenerateItemInput {
  batchId: string;
  itemId: string;
  /** The document as its page showed it (JSON), when somebody opened it there. */
  shown?: string;
}

// Validates and renders one batch item. A render failure comes back as status FAILED, not as an error. What is missing
// or left blank is told without the details of a contact this person may not see.
export async function generateBatchItemAction(
  input: GenerateItemInput,
): Promise<ActionResult<{ status: string; message: string; missing: string[]; blank: string[] }>> {
  try {
    const ctx = await requireCtx();
    const result = await generateBatchItem(ctx, input);
    return { ok: true, status: result.status, message: result.message, missing: await hideContactKeys(ctx, { itemId: input.itemId, missing: result.missing }), blank: await hideContactKeys(ctx, { itemId: input.itemId, missing: result.blank }) };
  } catch (err) {
    return mapActionError(err);
  }
}

