"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setResponseTags } from "@/server/forms/responses/set-response-tags";
import { normalizeResponseTags } from "@/server/forms/responses/normalize-response-tags";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Replaces a response's tags. The box takes commas or new lines; duplicates and extra tags are dropped before saving.
export async function setResponseTagsAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const submissionId = readText(formData, "submissionId");
    const tags = normalizeResponseTags(readText(formData, "tags").split(/[,\n\r]+/).slice(0, 200));
    await setResponseTags(ctx, { formId, submissionId, tags });
    revalidateForms(formId);
    return { ok: true, formId, submissionId };
  } catch (err) {
    return mapActionError(err);
  }
}
