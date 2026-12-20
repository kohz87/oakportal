"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";
import { extendDraft } from "@/server/forms/extend-draft";

// Gives a saved draft a later last day, with the reason kept in the audit history. Needs forms update.
export async function extendFormDraftAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const formId = String(formData.get("formId") ?? "");
    await extendDraft(ctx, {
      formId,
      draftId: String(formData.get("draftId") ?? ""),
      expiresOn: String(formData.get("expiresOn") ?? ""),
      reason: String(formData.get("reason") ?? ""),
    });
    revalidateForms(formId);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
