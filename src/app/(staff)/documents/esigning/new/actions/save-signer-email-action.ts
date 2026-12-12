"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setPrimaryContactEmail } from "@/server/contacts/set-primary-contact-email";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Makes an email the contact's main one. Contacts permission and audit are the service's.
export async function saveSignerEmailAction(input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await setPrimaryContactEmail(ctx, input);
    revalidatePath("/contacts");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
