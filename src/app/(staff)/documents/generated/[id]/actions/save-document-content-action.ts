"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import type { ActionResult } from "../../../../_shared/action-result";
import { formText } from "../../../../_shared/form-text";
import { mapActionError } from "../../../../_shared/map-action-error";

// Saves the edited text of a draft generated document and prints its PDF again.
export async function saveDocumentContentAction(_previous: unknown, formData: FormData): Promise<ActionResult<{ revision: number }>> {
  const documentId = formText(formData, "documentId") ?? "";
  const html = formData.get("html");
  const revision = Number(formText(formData, "revision") ?? "");
  try {
    const ctx = await requireCtx();
    const saved = await updateDocumentContent(ctx, { documentId, html: typeof html === "string" ? html : "", revision });
    revalidatePath("/documents/generated/" + documentId);
    revalidatePath("/documents/generated/" + documentId + "/edit");
    return { ok: true, revision: saved.revision };
  } catch (err) {
    return mapActionError(err);
  }
}
