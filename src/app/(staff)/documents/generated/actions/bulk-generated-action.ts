"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { runBulkGeneratedDocuments, type BulkOutcome } from "@/server/generation/run-bulk-generated-documents";
import type { BulkGeneratedAction } from "@/server/generation/bulk-skip-reason";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Runs one bulk action over the ticked documents and returns what happened to each. Refusals are per document, so this only fails for a
// request that is not valid at all (or a person who may not act on the list).
export async function bulkGeneratedAction(input: {
  action: BulkGeneratedAction;
  documentIds: string[];
  reason?: string;
}): Promise<ActionResult<{ outcomes: BulkOutcome[] }>> {
  try {
    const ctx = await requireCtx();
    const outcomes = await runBulkGeneratedDocuments(ctx, input);
    revalidatePath("/documents/generated");
    return { ok: true, outcomes };
  } catch (err) {
    return mapActionError(err);
  }
}
