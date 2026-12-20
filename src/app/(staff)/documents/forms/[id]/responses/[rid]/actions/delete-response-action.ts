"use server";

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteResponse } from "@/server/forms/responses/delete-response";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Deletes one response with a reason, then goes back to the form's responses. The redirect is outside the try, since it throws by design.
export async function deleteResponseAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  const formId = readText(formData, "formId");
  try {
    const ctx = await requireCtx();
    await deleteResponse(ctx, { formId, submissionId: readText(formData, "submissionId"), reason: readText(formData, "reason") });
    revalidateForms(formId);
  } catch (err) {
    return mapActionError(err);
  }
  redirect("/documents/forms/" + encodeURIComponent(formId) + "?tab=responses");
}
