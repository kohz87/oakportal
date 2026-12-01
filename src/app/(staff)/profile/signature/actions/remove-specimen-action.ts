"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { removeSignatureSpecimen } from "@/server/profile/remove-signature-specimen";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";

// Removes the person's saved signature or initials. A refusal (or any failure) comes back as a message for the dialog to show.
export async function removeSpecimenAction(formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await removeSignatureSpecimen(ctx, { kind: formText(formData, "kind") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/profile/signature");
  return { ok: true };
}
