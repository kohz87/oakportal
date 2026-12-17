"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { pinSigner } from "@/server/esigning/pin-signer";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Pins a contact as a quick signer for the workspace. Permissions and audit are the service's.
export async function pinSignerAction(contactId: string): Promise<ActionResult> {
  try {
    await pinSigner(await requireCtx(), { contactId });
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
