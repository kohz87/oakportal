"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteForm } from "@/server/forms/delete-form";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Moves an archived form to the recycle bin. Only an archived form can go; the service refuses the rest.
export async function deleteFormAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    await deleteForm(ctx, { formId });
    revalidateForms(null);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
