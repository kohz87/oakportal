"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { unlinkContactFromCompany } from "@/server/contacts/unlink-contact-from-company";
import { actionErrorOf } from "./action-error";
import type { ActionResult } from "./action-result";

// Ends one role of a contact at a company. The role is always passed, so other roles stay in place.
export async function unlinkContactAction(input: {
  companyId: string;
  contactId: string;
  relationship: string;
}): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await unlinkContactFromCompany(ctx, input);
  } catch (err) {
    return actionErrorOf(err);
  }
  revalidatePath("/contacts/" + input.contactId);
  revalidatePath("/companies/" + input.companyId);
  return { ok: true };
}
