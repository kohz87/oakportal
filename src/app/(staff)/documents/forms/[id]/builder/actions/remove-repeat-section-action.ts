"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { removeRepeatSection } from "@/server/forms/remove-repeat-section";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Removes a repeating section's two markers. The questions inside stay on the form.
export async function removeRepeatSectionAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    await removeRepeatSection(ctx, { formId, fieldId: readText(formData, "fieldId") });
    revalidateForms(formId);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
