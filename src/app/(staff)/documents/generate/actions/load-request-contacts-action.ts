"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { listRequestContacts, type RequestContact } from "@/server/requests/list-request-contacts";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// The people at a company who can be sent a document request (they have an email address).
export async function loadRequestContactsAction(companyId: string): Promise<ActionResult<{ contacts: RequestContact[] }>> {
  try {
    const ctx = await requireCtx();
    return { ok: true, contacts: await listRequestContacts(ctx, String(companyId)) };
  } catch (err) {
    return mapActionError(err);
  }
}
