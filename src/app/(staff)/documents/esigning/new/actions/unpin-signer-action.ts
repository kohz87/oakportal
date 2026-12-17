"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { unpinSigner } from "@/server/esigning/unpin-signer";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Takes a contact off the quick signers. Permissions and audit are the service's.
export async function unpinSignerAction(contactId: string): Promise<ActionResult> {
  try {
    await unpinSigner(await requireCtx(), { contactId });
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
