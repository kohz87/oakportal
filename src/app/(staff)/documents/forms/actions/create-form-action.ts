"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { createForm } from "@/server/forms/create-form";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Creates a draft form from the "New form" panel. The panel then opens the builder.
export async function createFormAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const tags = readText(formData, "tags").split(",").map((tag) => tag.trim()).filter((tag) => tag !== "");
    const form = await createForm(ctx, { title: readText(formData, "title"), tags });
    revalidateForms(form.id);
    return { ok: true, formId: form.id };
  } catch (err) {
    return mapActionError(err);
  }
}
