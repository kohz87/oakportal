"use server";

import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { requireCtx } from "@/lib/auth/require-ctx";
import { extendDraft } from "@/server/forms/extend-draft";
import { remindDraft } from "@/server/forms/remind-draft";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Extends a saved draft by 30 days, or emails its resume link; the form's "intent" field says which.
export async function draftReminderAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  const formId = readText(formData, "formId");
  const input = { formId, draftId: readText(formData, "draftId") };
  try {
    const ctx = await requireCtx();
    let maybeSent = false;
    if (readText(formData, "intent") === "extend") await extendDraft(ctx, input);
    else maybeSent = (await remindDraft(ctx, input)).maybeSent;
    revalidateForms(formId);
    return { ok: true, ...(maybeSent ? { maybeSent: true } : {}) };
  } catch (err) {
    return mapActionError(err);
  }
}
