"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { ValidationError } from "@/lib/errors";
import { saveWordDocumentContent } from "@/server/generation/save-word-document-content";
import type { ActionResult } from "../../../../_shared/action-result";
import { formText } from "../../../../_shared/form-text";
import { mapActionError } from "../../../../_shared/map-action-error";

// Saves the Word file edited in the in-app editor. The PDF is printed again when the server can make one.
export async function saveWordContentAction(formData: FormData): Promise<ActionResult<{ revision: number; hasPdf: boolean }>> {
  try {
    const ctx = await requireCtx();
    const file = formData.get("file");
    if (!(file instanceof Blob)) return mapActionError(new ValidationError("Choose a Word file to save."));
    const bytes = new Uint8Array(await file.arrayBuffer());
    const documentId = formText(formData, "documentId") ?? "";
    const revision = Number(formText(formData, "revision"));
    const saved = await saveWordDocumentContent(ctx, { documentId, revision, bytes });
    revalidatePath("/documents/generated/" + documentId);
    revalidatePath("/documents/generated/" + documentId + "/edit");
    return { ok: true, revision: saved.revision, hasPdf: saved.hasPdf };
  } catch (err) {
    return mapActionError(err);
  }
}
