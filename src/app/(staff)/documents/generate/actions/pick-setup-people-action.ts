"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { pickSetupPeople } from "@/server/generation/setup/pick-setup-people";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import type { SetupRef } from "../_lib/setup-input";

// One person to add to a list of a document that is not made yet. Saves nothing.
export async function pickSetupPeopleAction(input: SetupRef & { templateId: string; list: string; person: string }): Promise<ActionResult<{ people: LivePerson[] }>> {
  try {
    return { ok: true, people: await pickSetupPeople(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
