"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { renameGeneratedDocument } from "@/server/generation/rename-generated-document";
import type { ActionResult } from "../../../../_shared/action-result";
import { formText } from "../../../../_shared/form-text";
import { mapActionError } from "../../../../_shared/map-action-error";

// Renames a generated document.
export async function renameGeneratedAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const documentId = formText(formData, "documentId") ?? "";
  const title = formText(formData, "title") ?? "";
  try {
    const ctx = await requireCtx();
    await renameGeneratedDocument(ctx, { documentId, title });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/documents/generated/" + documentId);
  revalidatePath("/documents/generated");
  return { ok: true };
}
