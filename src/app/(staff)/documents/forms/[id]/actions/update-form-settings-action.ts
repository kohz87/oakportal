"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { updateFormSettings } from "@/server/forms/update-form-settings";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Saves the name, description and tags of a form from the settings tab.
export async function updateFormSettingsAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const description = readText(formData, "description");
    const tags = readText(formData, "tags").split(",").map((tag) => tag.trim()).filter((tag) => tag !== "");
    await updateFormSettings(ctx, { formId, title: readText(formData, "title"), description: description || null, tags });
    revalidateForms(formId);
    return { ok: true, formId };
  } catch (err) {
    return mapActionError(err);
  }
}
