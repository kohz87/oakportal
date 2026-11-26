"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setFieldOptionPreset } from "@/server/forms/set-field-option-preset";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Fills a choice question from an option list, or detaches it from the list.
export async function setFieldPresetAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const presetId = readText(formData, "presetId");
    await setFieldOptionPreset(ctx, { formId, fieldId: readText(formData, "fieldId"), presetId: presetId || null });
    revalidateForms(formId);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
