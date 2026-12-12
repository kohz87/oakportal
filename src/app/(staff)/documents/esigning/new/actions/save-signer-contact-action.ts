"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { saveSignerContact, type SignerContactOutcome } from "@/server/esigning/save-signer-contact";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Saves a new signer's email to Contacts, and links an officer to the contact. Permissions and audit are the service's.
export async function saveSignerContactAction(input: unknown): Promise<ActionResult<{ outcome: SignerContactOutcome }>> {
  try {
    const ctx = await requireCtx();
    const outcome = await saveSignerContact(ctx, input);
    revalidatePath("/contacts");
    revalidatePath("/companies", "layout");
    return { ok: true, outcome };
  } catch (err) {
    return mapActionError(err);
  }
}
