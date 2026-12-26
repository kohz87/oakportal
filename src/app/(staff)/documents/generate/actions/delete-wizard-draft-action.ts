"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteWizardDraft } from "@/server/generation/drafts/delete-wizard-draft";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Deletes one of the person's own drafts from the drafts list.
export async function deleteWizardDraftAction(id: string): Promise<ActionResult> {
  try {
    await deleteWizardDraft(await requireCtx(), id);
    revalidatePath("/documents/generate");
    revalidatePath("/documents/generated");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
