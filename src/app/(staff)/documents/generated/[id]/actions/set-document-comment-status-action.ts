"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setDocumentCommentStatus } from "@/server/generation/set-document-comment-status";
import type { ActionResult } from "../../../../_shared/action-result";
import { formText } from "../../../../_shared/form-text";
import { mapActionError } from "../../../../_shared/map-action-error";

// Resolves or reopens a comment on a generated document.
export async function setDocumentCommentStatusAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const documentId = formText(formData, "documentId") ?? "";
  const commentId = formText(formData, "commentId") ?? "";
  const status = formText(formData, "status") ?? "";
  try {
    const ctx = await requireCtx();
    await setDocumentCommentStatus(ctx, { documentId, commentId, status });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/documents/generated/" + documentId);
  return { ok: true };
}

