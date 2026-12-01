"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { requireCtx } from "@/lib/auth/require-ctx";
import { saveContactForm } from "@/server/contacts/save-contact-form";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { purposeChange } from "./purpose-change";
import { readContactForm } from "./read-contact-form";
import { toUpdateInput } from "./to-update-input";

// Saves the edit form: the contact's own fields and its main email and phone, together in one transaction. An email or phone is
// checked only when it differs from the saved one, so an old odd value never blocks an unrelated edit. A form without the email
// and phone boxes (an older page) leaves them as they are.
export async function updateContactAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const values = readContactForm(formData);
  const detail = (kind: "email" | "phone") => (formData.has(kind) ? { value: values[kind], detailId: values[kind === "email" ? "emailDetailId" : "phoneDetailId"] || null, expected: values[kind === "email" ? "emailSaved" : "phoneSaved"] ?? "" } : undefined);
  try {
    const ctx = await requireCtx();
    const email = detail("email");
    const phone = detail("phone");
    await saveContactForm(ctx, {
      contact: toUpdateInput(values),
      email: email && { ...email, detailType: "EMAIL" },
      phone: phone && { ...phone, detailType: "PHONE" },
      purposes: formData.has("purposesSaved") ? purposeChange(values) : undefined,
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts");
  revalidatePath("/contacts/" + values.contactId);
  await setFlashMessage("contact-saved");
  redirect("/contacts/" + values.contactId);
}
