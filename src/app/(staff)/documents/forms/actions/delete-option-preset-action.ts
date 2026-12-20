"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteOptionPreset } from "@/server/forms/delete-option-preset";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "../_lib/form-action-state";
import { revalidateForms } from "../_lib/revalidate-forms";

// Deletes an unused list. A list in use or a built-in list refuses, with the reason in the message.
export async function deleteOptionPresetAction(input: { presetId: string }): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    await deleteOptionPreset(ctx, input);
    revalidateForms(null);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
