"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { addContactScreening } from "@/server/contacts/screening/add-contact-screening";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { mapActionError } from "../../_shared/map-action-error";

export async function addContactScreeningAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const text = (name: string) => String(formData.get(name) ?? "");
  try {
    await addContactScreening(await requireCtx(), { contactId: text("contactId"), outcome: text("outcome"), checkedOn: text("checkedOn"), note: text("note") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts/" + text("contactId"));
  return { ok: true };
}
