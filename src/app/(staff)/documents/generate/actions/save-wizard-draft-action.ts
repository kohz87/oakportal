"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { draftClashResult, type DraftClashFailure } from "../_lib/draft-clash-result";

// Saves the wizard's choices as the person's own draft (a new one, or over the draft with the given id, while nobody saved it since
// seenAt). The page is not read again: it goes on saving while somebody types.
export async function saveWizardDraftAction(input: { id?: string; seenAt?: string; state: unknown }): Promise<ActionResult<{ id: string; savedAt: string }> | DraftClashFailure> {
  try {
    const ctx = await requireCtx();
    try {
      const saved = await saveWizardDraft(ctx, input);
      return { ok: true, id: saved.id, savedAt: saved.updatedAt.toISOString() };
    } catch (err) {
      const clash = await draftClashResult(ctx, err, input.id);
      if (clash) return clash;
      throw err;
    }
  } catch (err) {
    return mapActionError(err);
  }
}
