"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import type { ActionResult } from "../../../../_shared/action-result";
import { formText } from "../../../../_shared/form-text";
import { mapActionError } from "../../../../_shared/map-action-error";

// Puts a finalised document back to draft, with a reason.
export async function unlockGeneratedAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const documentId = formText(formData, "documentId") ?? "";
  const reason = formText(formData, "reason") ?? "";
  try {
    const ctx = await requireCtx();
    await unlockGeneratedDocument(ctx, { documentId, reason });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/documents/generated/" + documentId);
  revalidatePath("/documents/generated");
  return { ok: true };
}

