"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { saveFormField } from "@/server/forms/save-form-field";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readLines } from "@/app/(staff)/documents/forms/_lib/read-lines";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Saves everything in the question panel at once (one server change, all rules checked first). The record mapping and option
// list are sent only when they differ from what was loaded.
export async function saveFormFieldAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  const formId = readText(formData, "formId");
  try {
    const ctx = await requireCtx();
    const conditionKey = readText(formData, "conditionFieldKey");
    const conditionValue = readText(formData, "conditionEquals");
    const mapTo = readText(formData, "mapTo");
    const presetId = readText(formData, "presetId");
    const mappingChanged = formData.has("mapTo") && mapTo !== readText(formData, "originalMapTo");
    const presetChanged = formData.has("presetId") && presetId !== readText(formData, "originalPresetId");
    await saveFormField(ctx, {
      formId,
      fieldId: readText(formData, "fieldId"),
      label: readText(formData, "label"),
      isRequired: formData.get("isRequired") === "on",
      ...(formData.has("choices") ? { choices: readLines(readText(formData, "choices")) } : {}),
      ...(formData.has("conditionFieldKey") ? { condition: conditionKey && conditionValue ? { fieldKey: conditionKey, equals: conditionValue } : null } : {}),
      ...(mappingChanged ? { mapTo: mapTo || null } : {}),
      ...(presetChanged ? { presetId: presetId || null } : {}),
    });
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  } finally {
    revalidateForms(formId);
  }
}
