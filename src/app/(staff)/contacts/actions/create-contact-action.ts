"use server";

import { summariseFieldErrors } from "@/lib/validation/summarise-field-errors";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import "@/lib/validation/install-zod-messages";
import { createContact } from "@/server/contacts/create-contact";
import { newContactDetailSchema } from "@/server/contacts/schemas";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { readContactForm } from "./read-contact-form";
import { toCreateInput } from "./to-create-input";
import { toDetailInputs } from "./to-detail-inputs";

// Creates the contact with its email and phone in one transaction. The details are checked first so the form can
// show which field is wrong; a failure anywhere leaves nothing behind.
export async function createContactAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const values = readContactForm(formData);
  const details = toDetailInputs(values);
  const fieldErrors: Record<string, string[]> = {};
  for (const input of details) {
    const parsed = newContactDetailSchema.safeParse(input);
    if (parsed.success) continue;
    const field = input.detailType === "EMAIL" ? "email" : "phone";
    for (const issue of parsed.error.issues) (fieldErrors[field] ??= []).push(issue.message);
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, error: summariseFieldErrors(fieldErrors), fieldErrors };

  let contactId = "";
  try {
    const ctx = await requireCtx();
    contactId = (await createContact(ctx, { ...toCreateInput(values), details })).id;
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts");
  redirect("/contacts/" + contactId);
}
