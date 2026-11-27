"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { continueConversation } from "@/server/assistant/continue-conversation";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";

// Adds a message to one of the person's own conversations.
export async function continueConversationAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const content = formText(formData, "message") ?? "";
    await continueConversation(ctx, { id: formText(formData, "id"), messages: [{ role: "user", content }] });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/profile/assistant");
  return { ok: true };
}
