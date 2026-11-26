"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { addContactDetail } from "@/server/contacts/add-contact-detail";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult, ActionState } from "../../_shared/action-result";

export async function addContactDetailAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const contactId = String(formData.get("contactId") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  try {
    const ctx = await requireCtx();
    await addContactDetail(ctx, {
      contactId,
      detailType: String(formData.get("detailType") ?? ""),
      value: String(formData.get("value") ?? "").trim(),
      label: label || undefined,
      purposes: formData.getAll("purposes").map(String),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts/" + contactId);
  return { ok: true };
}
