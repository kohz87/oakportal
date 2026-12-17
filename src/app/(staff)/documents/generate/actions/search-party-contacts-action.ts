"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { Party } from "@/lib/templates/party/party-types";
import { searchPartyContacts } from "@/server/generation/people/search-party-contacts";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Contacts whose name or e-mail matches the search, for picking a person from any contact.
export async function searchPartyContactsAction(input: { search: string }): Promise<ActionResult<{ parties: Party[] }>> {
  try {
    const ctx = await requireCtx();
    return { ok: true, parties: await searchPartyContacts(ctx, input) };
  } catch (err) {
    return mapActionError(err);
  }
}
