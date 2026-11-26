"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import type { ActionResult } from "../../../../_shared/action-result";
import { formText } from "../../../../_shared/form-text";
import { mapActionError } from "../../../../_shared/map-action-error";

// Locks a draft and files its PDF in the company vault.
export async function finaliseGeneratedAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const documentId = formText(formData, "documentId") ?? "";

  try {
    const ctx = await requireCtx();
    await finaliseGeneratedDocument(ctx, { documentId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/documents/generated/" + documentId);
  revalidatePath("/documents/generated");
  return { ok: true };
}

