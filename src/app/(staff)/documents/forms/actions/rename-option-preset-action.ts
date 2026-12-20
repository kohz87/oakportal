"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { renameOptionPreset } from "@/server/forms/rename-option-preset";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "../_lib/form-action-state";
import { revalidateForms } from "../_lib/revalidate-forms";

// Renames a list from its row. A built-in list refuses, with the reason in the message.
export async function renameOptionPresetAction(input: { presetId: string; name: string }): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    await renameOptionPreset(ctx, input);
    revalidateForms(null);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
