"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { getForm } from "@/server/forms/get-form";
import { moveItem } from "@/server/forms/move-item";
import { reorderFormFields } from "@/server/forms/reorder-form-fields";
import { ValidationError } from "@/lib/errors";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Moves one question up or down by swapping it with its neighbour.
export async function moveFormFieldAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const fieldId = readText(formData, "fieldId");
    const direction = readText(formData, "direction");
    if (direction !== "up" && direction !== "down") throw new ValidationError("Choose up or down.");
    const form = await getForm(ctx, formId);
    const ids = form.fields.map((field) => field.id);
    const index = ids.indexOf(fieldId);
    if (index < 0) throw new ValidationError("That question is not on this form.");
    await reorderFormFields(ctx, { formId, fieldIds: moveItem(ids, index, direction) });
    revalidateForms(formId);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
