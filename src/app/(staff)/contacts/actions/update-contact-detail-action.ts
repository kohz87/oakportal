"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateContactDetail } from "@/server/contacts/update-contact-detail";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult, ActionState } from "../../_shared/action-result";

// Saves an edited detail. contactId is only used to refresh the contact page; the service checks the detail itself.
export async function updateContactDetailAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const contactId = String(formData.get("contactId") ?? "");
  try {
    const ctx = await requireCtx();
    await updateContactDetail(ctx, {
      detailId: String(formData.get("detailId") ?? ""),
      value: String(formData.get("value") ?? "").trim(),
      label: String(formData.get("label") ?? "").trim(),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts/" + contactId);
  revalidatePath("/contacts");
  return { ok: true };
}
