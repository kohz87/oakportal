"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { ClauseChoice } from "@/lib/templates/resolutions/clause-choice";
import { listClauseChoices } from "@/server/templates/list-clause-choices";
import type { ActionResult } from "../action-result";
import { mapActionError } from "../map-action-error";

// The standard clauses for "Add item" of a list of resolutions, read when it is opened.
export async function listClauseChoicesAction(): Promise<ActionResult<{ clauses: ClauseChoice[] }>> {
  try {
    return { ok: true, clauses: await listClauseChoices(await requireCtx()) };
  } catch (err) {
    return mapActionError(err);
  }
}
