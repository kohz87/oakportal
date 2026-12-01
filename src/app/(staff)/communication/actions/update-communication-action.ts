"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateCommunication } from "@/server/communication/update-communication";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { mapActionError } from "../../_shared/map-action-error";
import { withSingaporeOffset } from "../_lib/with-singapore-offset";

// Saves the changes to a logged call, meeting or note (channel, direction, when, subject and notes).
export async function updateCommunicationAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const text = (name: string) => String(formData.get(name) ?? "").trim();
  try {
    const ctx = await requireCtx();
    await updateCommunication(ctx, {
      communicationId: text("communicationId"),
      channel: text("channel"),
      direction: text("direction"),
      subject: text("subject") || undefined,
      body: text("body"),
      sentAt: withSingaporeOffset(text("sentAt")),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/communication");
  revalidatePath("/companies/[id]", "page");
  revalidatePath("/contacts/[id]", "page");
  return { ok: true };
}
