"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setFieldValidation } from "@/server/forms/set-field-validation";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Sets one or more rule values of an upload question (today only its file name template) from the settings tab.
export async function setFieldValidationAction(input: {
  formId: string;
  fieldId: string;
  patch: Record<string, string | number | boolean | null>;
}): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    await setFieldValidation(ctx, input);
    revalidateForms(input.formId);
    return { ok: true, formId: input.formId };
  } catch (err) {
    return mapActionError(err);
  }
}
