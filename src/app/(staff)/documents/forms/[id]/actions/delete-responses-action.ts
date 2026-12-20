"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteResponses } from "@/server/forms/responses/delete-responses";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Deletes the ticked responses with one reason. When some could not be deleted the state is a failure that says how many went and why the
// others did not; the ones that went are gone either way.
export async function deleteResponsesAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const ids = readText(formData, "ids")
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id !== "");
    const result = await deleteResponses(ctx, { formId, submissionIds: ids, reason: readText(formData, "reason") });
    revalidateForms(formId);
    if (result.failed.length === 0) return { ok: true, formId };
    const reasons = result.failed.map((failure) => failure.message).join(" ");
    return {
      ok: false,
      error: "Deleted " + result.deleted + ". " + result.failed.length + " could not be deleted. " + reasons,
      fieldErrors: {},
    };
  } catch (err) {
    return mapActionError(err);
  }
}
