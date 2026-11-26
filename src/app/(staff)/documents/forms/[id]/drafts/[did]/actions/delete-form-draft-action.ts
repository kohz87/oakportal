"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteDraft } from "@/server/forms/delete-draft";
import { redirect } from "next/navigation";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Deletes a saved draft, then returns to the form's drafts tab.
export async function deleteFormDraftAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  const formId = readText(formData, "formId");
  try {
    const ctx = await requireCtx();
    await deleteDraft(ctx, { formId, draftId: readText(formData, "draftId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateForms(formId);
  redirect("/documents/forms/" + formId + "?tab=drafts");
}
