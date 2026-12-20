"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setResponseReviewStatus } from "@/server/forms/responses/set-response-review-status";
import type { ReviewStatus } from "@/server/forms/responses/review-status";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { ActionFailure } from "@/app/(staff)/_shared/action-result";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// The result of a review change: the state now and the state before it (the Undo target), or a failure.
export type ReviewActionState = { ok: true; status: ReviewStatus; previous: ReviewStatus } | ActionFailure | null;

// Sets a response's review state for the signed-in person. Returns the state before, so the page can offer Undo.
export async function setResponseReviewAction(_previous: ReviewActionState, formData: FormData): Promise<ReviewActionState> {
  try {
    const ctx = await requireCtx();
    const formId = readText(formData, "formId");
    const submissionId = readText(formData, "submissionId");
    const result = await setResponseReviewStatus(ctx, { formId, submissionId, status: readText(formData, "status") });
    revalidateForms(formId);
    return { ok: true, status: result.status, previous: result.previous };
  } catch (err) {
    return mapActionError(err);
  }
}
