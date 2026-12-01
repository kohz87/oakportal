"use server";

import { summariseFieldErrors } from "@/lib/validation/summarise-field-errors";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { Ctx } from "@/lib/ctx/types";
import "@/lib/validation/install-zod-messages";
import { createContact } from "@/server/contacts/create-contact";
import { newContactDetailSchema } from "@/server/contacts/schemas";
import { mapActionError } from "../../_shared/map-action-error";
import { mergeFieldErrors } from "../../_shared/merge-field-errors";
import { baseContactErrors } from "./base-contact-errors";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { readContactForm } from "./read-contact-form";
import { toCreateInput } from "./to-create-input";
import { toDetailInputs } from "./to-detail-inputs";

// Creates the contact with its email and phone in one transaction. The details are checked first so the form can
// show which field is wrong; a failure anywhere leaves nothing behind.
export async function createContactAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  let ctx: Ctx;
  try {
    ctx = await requireCtx();
  } catch (err) {
    return mapActionError(err);
  }
  const values = readContactForm(formData);
  const details = toDetailInputs(values);
  const fieldErrors: Record<string, string[]> = {};
  for (const input of details) {
    const parsed = newContactDetailSchema.safeParse(input);
    if (parsed.success) continue;
    const field = input.detailType === "EMAIL" ? "email" : "phone";
    for (const issue of parsed.error.issues) (fieldErrors[field] ??= []).push(issue.message);
  }
  if (Object.keys(fieldErrors).length > 0) {
    // The contact's own fields are checked too, so every wrong field shows at once.
    mergeFieldErrors(fieldErrors, baseContactErrors(values));
    return { ok: false, error: summariseFieldErrors(fieldErrors), fieldErrors };
  }

  let contactId = "";
  try {
    contactId = (await createContact(ctx, { ...toCreateInput(values), details })).id;
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts");
  redirect("/contacts/" + contactId);
}
