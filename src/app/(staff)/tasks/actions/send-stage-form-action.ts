"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { sendStageForm } from "@/server/tasks/stages/send-stage-form";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";

// Form request stage: sends the form link to the company contact.
export async function sendStageFormAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const { maybeSent } = await sendStageForm(ctx, { stageId: formText(formData, "stageId") ?? "" });
    revalidatePath("/tasks", "layout");
    // The stage is recorded as sent either way. The person sees this where an error would show, so they check before sending anything by hand.
    if (maybeSent) return { ok: false, error: "The form is recorded as sent, but the email may have been sent: check the Sent Items of the shared mailbox.", fieldErrors: {} };
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
