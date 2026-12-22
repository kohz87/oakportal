"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { pickLivePeople } from "@/server/generation/live/pick-live-people";
import type { ActionResult } from "../../../../../_shared/action-result";
import { mapActionError } from "../../../../../_shared/map-action-error";

// One person of the company's records to add to a list of this document, as the document keeps them. Saves nothing.
export async function pickLivePeopleAction(input: { documentId: string; list: string; person: string }): Promise<ActionResult<{ people: LivePerson[] }>> {
  try {
    return { ok: true, people: await pickLivePeople(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
