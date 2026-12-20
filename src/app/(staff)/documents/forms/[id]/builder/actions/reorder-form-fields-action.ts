"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { reorderFormFields } from "@/server/forms/reorder-form-fields";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

export interface ReorderFormFieldsInput {
  formId: string;
  fieldIds: string[];
}

// Sets the question order from the builder (drag or keyboard). The list must be exactly the form's questions.
export async function reorderFormFieldsAction(input: ReorderFormFieldsInput): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    await reorderFormFields(ctx, input);
    revalidateForms(input.formId);
    return { ok: true, formId: input.formId };
  } catch (err) {
    return mapActionError(err);
  }
}
