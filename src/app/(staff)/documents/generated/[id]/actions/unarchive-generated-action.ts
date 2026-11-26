"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { unarchiveGeneratedDocument } from "@/server/generation/unarchive-generated-document";
import type { ActionResult } from "../../../../_shared/action-result";
import { formText } from "../../../../_shared/form-text";
import { mapActionError } from "../../../../_shared/map-action-error";

// Brings an archived document back to the list.
export async function unarchiveGeneratedAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const documentId = formText(formData, "documentId") ?? "";
  try {
    const ctx = await requireCtx();
    await unarchiveGeneratedDocument(ctx, { documentId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/documents/generated/" + documentId);
  revalidatePath("/documents/generated");
  return { ok: true };
}
