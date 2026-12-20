"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { duplicateForm } from "@/server/forms/duplicate-form";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

export type DuplicateFormResult = { ok: true; formId: string } | { ok: false; error: string };

// Makes a draft copy of a form and returns the copy's id, so the caller can open its builder.
export async function duplicateFormAction(input: { formId: string }): Promise<DuplicateFormResult> {
  try {
    const ctx = await requireCtx();
    const copy = await duplicateForm(ctx, { formId: input.formId });
    revalidateForms(copy.id);
    return { ok: true, formId: copy.id };
  } catch (err) {
    const mapped = mapActionError(err);
    return { ok: false, error: mapped.error };
  }
}
