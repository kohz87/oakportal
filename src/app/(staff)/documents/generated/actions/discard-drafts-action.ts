"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { discardWizardDrafts } from "@/server/generation/drafts/discard-wizard-drafts";
import type { BulkOutcome } from "@/server/generation/run-bulk-generated-documents";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Discards the ticked drafts that have made nothing yet and returns what happened to each.
export async function discardDraftsAction(ids: string[]): Promise<ActionResult<{ outcomes: BulkOutcome[] }>> {
  try {
    const outcomes = await discardWizardDrafts(await requireCtx(), ids);
    revalidatePath("/documents/generate");
    revalidatePath("/documents/generated");
    return { ok: true, outcomes };
  } catch (err) {
    return mapActionError(err);
  }
}
