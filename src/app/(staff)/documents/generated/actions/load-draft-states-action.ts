"use server";

import { z } from "zod";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { loadDraftStates, type DraftStates } from "../_data/load-draft-states";
import { STATES_AT_ONCE } from "../_lib/states-at-once";

const inputSchema = z.object({ draftId: z.string(), companyIds: z.array(z.string()).max(STATES_AT_ONCE) });

// How the documents of a few companies stand in one of the person's unfinished batches. Changes nothing.
export async function loadDraftStatesAction(input: { draftId: string; companyIds: string[] }): Promise<ActionResult<{ states: DraftStates }>> {
  try {
    const { draftId, companyIds } = parseOrThrow(inputSchema, input);
    return { ok: true, states: await loadDraftStates(await requireCtx(), draftId, companyIds) };
  } catch (err) {
    return mapActionError(err);
  }
}
