"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { addFormField } from "@/server/forms/add-form-field";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";
import { readLines } from "@/app/(staff)/documents/forms/_lib/read-lines";

// Adds a question to the end of the form (or below the one named in afterFieldId) from the builder's add panel.
export async function addFormFieldAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    await addFormField(ctx, {
      formId,
      type: readText(formData, "type"),
      label: readText(formData, "label"),
      ...(readText(formData, "afterFieldId") ? { afterFieldId: readText(formData, "afterFieldId") } : {}),
      isRequired: formData.get("isRequired") === "on",
      choices: readLines(readText(formData, "choices")),
      ...(formData.get("fromList") === "1" ? { fromList: true } : {}),
      ...(readText(formData, "presetId") ? { presetId: readText(formData, "presetId") } : {}),
    });
    revalidateForms(formId);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
