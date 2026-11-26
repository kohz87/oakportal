"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { updateFormField } from "@/server/forms/update-form-field";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";
import { readLines } from "@/app/(staff)/documents/forms/_lib/read-lines";

// Saves a question's wording, requirement, choices and condition from the field drawer.
export async function updateFormFieldAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const conditionKey = readText(formData, "conditionFieldKey");
    const conditionValue = readText(formData, "conditionEquals");
    await updateFormField(ctx, {
      formId,
      fieldId: readText(formData, "fieldId"),
      label: readText(formData, "label"),
      isRequired: formData.get("isRequired") === "on",
      ...(formData.has("choices") ? { choices: readLines(readText(formData, "choices")) } : {}),
      ...(formData.has("conditionFieldKey")
        ? { condition: conditionKey && conditionValue ? { fieldKey: conditionKey, equals: conditionValue } : null }
        : {}),
    });
    revalidateForms(formId);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
