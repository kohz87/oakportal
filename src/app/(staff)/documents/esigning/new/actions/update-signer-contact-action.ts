"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateSignerContact } from "@/server/esigning/update-signer-contact";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Saves a signer's name and email to their linked contact. Permissions and audit are the service's.
export async function updateSignerContactAction(input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await updateSignerContact(ctx, input);
    revalidatePath("/contacts");
    revalidatePath("/companies", "layout");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
