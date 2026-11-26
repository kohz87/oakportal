"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { removeFormField } from "@/server/forms/remove-form-field";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Removes a question from the form. Answers already given to it stay on the responses.
export async function removeFormFieldAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    await removeFormField(ctx, { formId, fieldId: readText(formData, "fieldId") });
    revalidateForms(formId);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
