"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { RenamingUnfinishedError } from "@/server/forms/renaming-unfinished-error";
import { saveFormSettings } from "@/server/forms/save-form-settings";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Saves the part of a form's settings that a settings card changed. The patch holds only the keys that changed.
export async function saveFormSettingsAction(input: { formId: string; patch: Record<string, unknown> }): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    await saveFormSettings(ctx, { formId: input.formId, patch: input.patch });
    revalidateForms(input.formId);
    return { ok: true, formId: input.formId };
  } catch (err) {
    // The choice is stored even though the renaming stopped, so the card must be shown what is stored.
    if (err instanceof RenamingUnfinishedError) revalidateForms(input.formId);
    return mapActionError(err);
  }
}
