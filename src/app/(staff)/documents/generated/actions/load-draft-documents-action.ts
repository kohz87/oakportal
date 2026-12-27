"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { loadDraftDocuments, type DraftDocuments } from "@/server/generation/drafts/load-draft-documents";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// The documents of one of the person's unfinished batches, for its row in the list. Changes nothing.
export async function loadDraftDocumentsAction(draftId: string): Promise<ActionResult<{ draft: DraftDocuments }>> {
  try {
    return { ok: true, draft: await loadDraftDocuments(await requireCtx(), draftId) };
  } catch (err) {
    return mapActionError(err);
  }
}
