"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { saveConversation } from "@/server/assistant/save-conversation";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";

// Saves a new conversation (a title and a first message) as the person's own, then opens it.
export async function saveConversationAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  let id = "";
  try {
    const ctx = await requireCtx();
    const content = formText(formData, "message") ?? "";
    ({ id } = await saveConversation(ctx, { title: formText(formData, "title"), messages: [{ role: "user", content }] }));
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/profile/assistant");
  redirect("/profile/assistant?open=" + encodeURIComponent(id));
}
