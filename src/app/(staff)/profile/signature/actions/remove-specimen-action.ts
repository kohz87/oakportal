"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { removeSignatureSpecimen } from "@/server/profile/remove-signature-specimen";
import { formText } from "../../../_shared/form-text";

// Removes the person's saved signature or initials. A refusal leaves the page as it is.
export async function removeSpecimenAction(formData: FormData): Promise<void> {
  try {
    const ctx = await requireCtx();
    await removeSignatureSpecimen(ctx, { kind: formText(formData, "kind") });
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
  }
  revalidatePath("/profile/signature");
}
