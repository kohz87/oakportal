"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { renameConversation } from "@/server/assistant/rename-conversation";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";

// Renames one of the person's own conversations.
export async function renameConversationAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await renameConversation(ctx, { id: formText(formData, "id"), title: formText(formData, "title") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/profile/assistant");
  return { ok: true };
}
