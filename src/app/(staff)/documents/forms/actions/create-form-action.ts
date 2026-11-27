"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { createForm } from "@/server/forms/create-form";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "../_lib/form-action-state";
import { revalidateForms } from "../_lib/revalidate-forms";

// Creates a draft form from the name typed in the New form dialog. Nothing is created until the dialog's Create is pressed.
// A blank name is refused by the form schema, before anything is written.
export async function createFormAction(input: { title?: string }): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const form = await createForm(ctx, { title: (input.title ?? "").trim(), tags: [] });
    revalidateForms(form.id);
    return { ok: true, formId: form.id };
  } catch (err) {
    return mapActionError(err);
  }
}
