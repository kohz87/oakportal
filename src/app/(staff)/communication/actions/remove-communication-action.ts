"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { removeCommunication } from "@/server/communication/remove-communication";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { mapActionError } from "../../_shared/map-action-error";

// Removes a logged call, meeting or note after the person confirmed.
export async function removeCommunicationAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await removeCommunication(ctx, { communicationId: String(formData.get("communicationId") ?? "") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/communication");
  revalidatePath("/companies/[id]", "page");
  revalidatePath("/contacts/[id]", "page");
  return { ok: true };
}
