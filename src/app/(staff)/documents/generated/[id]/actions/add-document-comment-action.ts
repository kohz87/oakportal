"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { addDocumentComment } from "@/server/generation/add-document-comment";
import type { ActionResult } from "../../../../_shared/action-result";
import { formText } from "../../../../_shared/form-text";
import { mapActionError } from "../../../../_shared/map-action-error";

// Adds a comment to a generated document.
export async function addDocumentCommentAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const documentId = formText(formData, "documentId") ?? "";
  const content = formText(formData, "content") ?? "";
  try {
    const ctx = await requireCtx();
    await addDocumentComment(ctx, { documentId, content });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/documents/generated/" + documentId);
  revalidatePath("/documents/generated");
  return { ok: true };
}

