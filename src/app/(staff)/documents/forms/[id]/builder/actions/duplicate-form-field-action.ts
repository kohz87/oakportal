"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { duplicateFormField } from "@/server/forms/duplicate-form-field";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

export interface DuplicateFormFieldInput {
  formId: string;
  fieldId: string;
}

// Copies one question on the form, placed straight after the original.
export async function duplicateFormFieldAction(input: DuplicateFormFieldInput): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    await duplicateFormField(ctx, input);
    revalidateForms(input.formId);
    return { ok: true, formId: input.formId };
  } catch (err) {
    return mapActionError(err);
  }
}
