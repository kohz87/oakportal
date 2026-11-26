"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { saveSignatureSpecimen } from "@/server/profile/save-signature-specimen";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";

// Saves the drawn or uploaded image (a PNG data URL in the dataUrl field) as the person's signature or initials.
export async function saveSpecimenAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const dataUrl = formData.get("dataUrl");
  try {
    const ctx = await requireCtx();
    await saveSignatureSpecimen(ctx, { kind: formText(formData, "kind"), dataUrl: typeof dataUrl === "string" ? dataUrl : "" });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/profile/signature");
  return { ok: true };
}
