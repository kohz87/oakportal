"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { remakeBatchDraft } from "@/server/generation/signing/remake-batch-draft";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Puts an empty draft in the place of one of the batch that is gone or lost its file. The page then makes it like any other.
export async function remakeBatchDraftAction(input: { batchId: string; documentId: string }): Promise<ActionResult<{ documentId: string }>> {
  try {
    return { ok: true, ...(await remakeBatchDraft(await requireCtx(), input)) };
  } catch (err) {
    return mapActionError(err);
  }
}
