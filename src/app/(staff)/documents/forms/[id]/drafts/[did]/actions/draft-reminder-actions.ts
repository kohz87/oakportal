"use server";

import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { requireCtx } from "@/lib/auth/require-ctx";
import { remindDraft } from "@/server/forms/remind-draft";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Emails a saved draft's resume link to its respondent as a reminder.
export async function draftReminderAction(_previous: FormActionState, formData: FormData): Promise<FormActionState> {
  const formId = readText(formData, "formId");
  const input = { formId, draftId: readText(formData, "draftId") };
  try {
    const ctx = await requireCtx();
    const { maybeSent } = await remindDraft(ctx, input);
    revalidateForms(formId);
    return { ok: true, ...(maybeSent ? { maybeSent: true } : {}) };
  } catch (err) {
    return mapActionError(err);
  }
}
