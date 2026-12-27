"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { renewBatchItem } from "@/server/generation/sections/renew-batch-item";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import type { SetupInput } from "../_lib/setup-input";

// Puts one draft that could not be made on its template as it is now, with the answers of its page. The page then makes it like any other.
export async function renewBatchItemAction(input: { batchId: string; itemId: string; answers: SetupInput & { fillDefaults: true } }): Promise<ActionResult> {
  try {
    await renewBatchItem(await requireCtx(), input);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
