"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateContact } from "@/server/contacts/update-contact";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { readContactForm } from "./read-contact-form";
import { toUpdateInput } from "./to-update-input";

export async function updateContactAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const values = readContactForm(formData);
  try {
    const ctx = await requireCtx();
    await updateContact(ctx, toUpdateInput(values));
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts");
  revalidatePath("/contacts/" + values.contactId);
  await setFlashMessage("contact-saved");
  redirect("/contacts/" + values.contactId);
}
