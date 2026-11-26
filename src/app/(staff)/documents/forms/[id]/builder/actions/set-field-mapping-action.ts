"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setFieldMapping } from "@/server/forms/set-field-mapping";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Maps a question onto a record field, or clears the mapping when none is chosen.
export async function setFieldMappingAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const mapTo = readText(formData, "mapTo");
    await setFieldMapping(ctx, { formId, fieldId: readText(formData, "fieldId"), mapTo: mapTo || null });
    revalidateForms(formId);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
