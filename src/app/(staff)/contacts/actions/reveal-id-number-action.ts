"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { revealIdNumber } from "@/server/contacts/reveal-id-number";
import { actionErrorOf } from "./action-error";
import type { ActionResult } from "./action-result";

// Returns the plain ID number. The service writes a VIEW audit entry on every call, so this runs only on a click.
export async function revealIdNumberAction(contactId: string): Promise<ActionResult<{ idNumber: string }>> {
  try {
    const ctx = await requireCtx();
    const idNumber = await revealIdNumber(ctx, { contactId });
    return { ok: true, idNumber };
  } catch (err) {
    return actionErrorOf(err);
  }
}
