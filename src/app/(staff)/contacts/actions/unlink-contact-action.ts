"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { unlinkContactFromCompany } from "@/server/contacts/unlink-contact-from-company";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult } from "../../_shared/action-result";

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
    return mapActionError(err);
  }
  revalidatePath("/contacts/" + input.contactId);
  revalidatePath("/companies/" + input.companyId);
  return { ok: true };
}
