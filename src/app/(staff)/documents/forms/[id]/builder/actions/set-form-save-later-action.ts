"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setFormSaveLater } from "@/server/forms/set-form-save-later";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";

// Turns "clients can save and come back" on or off for a form.
export async function setFormSaveLaterAction(formId: string, saveAndContinue: boolean): Promise<ActionResult> {
  try {
    await setFormSaveLater(await requireCtx(), { formId, saveAndContinue });
    revalidateForms(formId);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
