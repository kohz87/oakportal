"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { markSubmissionReviewed } from "@/server/forms/mark-submission-reviewed";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Stamps a response reviewed (or clears the stamp) for the signed-in person.
export async function markSubmissionReviewedAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const submissionId = readText(formData, "submissionId");
    await markSubmissionReviewed(ctx, { formId, submissionId, reviewed: readText(formData, "reviewed") !== "0" });
    revalidateForms(formId);
    return { ok: true, formId, submissionId };
  } catch (err) {
    return mapActionError(err);
  }
}
