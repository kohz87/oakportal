"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Saves the wizard's choices as the person's own draft (a new one, or over the draft with the given id).
export async function saveWizardDraftAction(input: { id?: string; state: unknown }): Promise<ActionResult<{ id: string }>> {
  try {
    const saved = await saveWizardDraft(await requireCtx(), input);
    revalidatePath("/documents/generate");
    return { ok: true, id: saved.id };
  } catch (err) {
    return mapActionError(err);
  }
}
