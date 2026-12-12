"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { removeFieldRule } from "@/server/forms/remove-field-rule";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Removes the imported show or hide rule from one question, when the person has confirmed it in the builder.
export async function removeFieldRuleAction(formId: string, fieldId: string): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    await removeFieldRule(ctx, { formId, fieldId });
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  } finally {
    revalidateForms(formId);
  }
}
