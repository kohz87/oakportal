"use server";

import { summariseFieldErrors } from "@/lib/validation/summarise-field-errors";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { Ctx } from "@/lib/ctx/types";
import "@/lib/validation/install-zod-messages";
import { createContact } from "@/server/contacts/create-contact";
import { findSimilarContacts } from "@/server/contacts/find-similar-contacts";
import { newContactDetailSchema } from "@/server/contacts/schemas";
import { mapActionError } from "../../_shared/map-action-error";
import { mergeFieldErrors } from "../../_shared/merge-field-errors";
import { baseContactErrors } from "./base-contact-errors";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { readContactForm } from "./read-contact-form";
import { isConfirmedMatch } from "./is-confirmed-match";
import { possibleMatchFailure } from "./possible-match-failure";
import { toCreateInput } from "./to-create-input";
import { toDetailInputs } from "./to-detail-inputs";

// Creates the contact with its email and phone in one transaction. A possible duplicate (a matching name, email or phone) is returned first. The details are checked first so the form can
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
  // The contact's own fields are checked too, so every wrong field shows at once, and before any possible match is raised.
  mergeFieldErrors(fieldErrors, baseContactErrors(values));
  if (Object.keys(fieldErrors).length > 0) return { ok: false, error: summariseFieldErrors(fieldErrors), fieldErrors };

  let contactId = "";
  try {
    // A name, email or phone already on another contact is a warning, not a block: Create anyway counts only for the same name, email and phone.
    if (!isConfirmedMatch(formData, values)) {
      const matches = await findSimilarContacts(ctx, { fullName: values.fullName, email: values.email, phone: values.phone });
      if (matches.length > 0) return possibleMatchFailure(matches, { fullName: values.fullName, email: values.email, phone: values.phone });
    }
    contactId = (await createContact(ctx, { ...toCreateInput(values), details })).id;
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts");
  await setFlashMessage("contact-created");
  redirect("/contacts/" + contactId);
}
