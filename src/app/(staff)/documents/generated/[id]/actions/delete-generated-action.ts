"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { deleteGeneratedDocument } from "@/server/generation/delete-generated-document";
import type { ActionResult } from "../../../../_shared/action-result";
import { formText } from "../../../../_shared/form-text";
import { mapActionError } from "../../../../_shared/map-action-error";

// Moves a generated document to the recycle bin. Refused while an envelope or agreement uses it. On success the list opens with a note.
export async function deleteGeneratedAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await deleteGeneratedDocument(ctx, { documentId: formText(formData, "documentId") ?? "", reason: formText(formData, "reason") ?? "" });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/documents/generated");
  await setFlashMessage("document-deleted");
  redirect("/documents/generated");
}
