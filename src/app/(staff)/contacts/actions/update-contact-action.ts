"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateContact } from "@/server/contacts/update-contact";
import { actionErrorOf } from "./action-error";
import type { ActionResult, FormState } from "./action-result";
import { readContactForm } from "./read-contact-form";
import { toUpdateInput } from "./to-update-input";

export async function updateContactAction(_state: FormState, formData: FormData): Promise<ActionResult> {
  const values = readContactForm(formData);
  try {
    const ctx = await requireCtx();
    await updateContact(ctx, toUpdateInput(values));
  } catch (err) {
    return actionErrorOf(err);
  }
  revalidatePath("/contacts");
  revalidatePath("/contacts/" + values.contactId);
  redirect("/contacts/" + values.contactId);
}
