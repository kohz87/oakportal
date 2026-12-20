"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteResponseAttachment } from "@/server/forms/responses/delete-response-attachment";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Deletes one file from a response, with a reason.
export async function deleteAttachmentAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const submissionId = readText(formData, "submissionId");
    await deleteResponseAttachment(ctx, { formId, submissionId, uploadId: readText(formData, "uploadId"), reason: readText(formData, "reason") });
    revalidateForms(formId);
    return { ok: true, formId, submissionId };
  } catch (err) {
    return mapActionError(err);
  }
}
