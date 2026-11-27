"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteConversation } from "@/server/assistant/delete-conversation";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";

// Deletes one of the person's own conversations.
export async function deleteConversationAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await deleteConversation(ctx, { id: formText(formData, "id") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/profile/assistant");
  return { ok: true };
}
