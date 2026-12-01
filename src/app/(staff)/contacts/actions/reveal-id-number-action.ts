"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { revealIdNumber } from "@/server/contacts/reveal-id-number";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult } from "../../_shared/action-result";

// Returns the plain ID number. The service writes a VIEW audit entry on every call (with the reason given), so this runs only on a click.
export async function revealIdNumberAction(contactId: string, reason: string): Promise<ActionResult<{ idNumber: string }>> {
  try {
    const ctx = await requireCtx();
    const idNumber = await revealIdNumber(ctx, { contactId, reason });
    return { ok: true, idNumber };
  } catch (err) {
    return mapActionError(err);
  }
}
