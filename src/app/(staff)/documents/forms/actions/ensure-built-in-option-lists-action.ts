"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { ensureBuiltInOptionLists } from "@/server/forms/ensure-built-in-option-lists";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import type { FormActionState } from "../_lib/form-action-state";
import { revalidateForms } from "../_lib/revalidate-forms";

// Adds the built-in lists (countries, nationalities, currencies, SSIC codes) the workspace does not have yet. Runs when a person
// opens the lists dialog, never while a page loads. Safe to repeat: it adds only what is missing.
export async function ensureBuiltInOptionListsAction(): Promise<FormActionState> {
  try {
    const ctx = await requireCtx();
    const added = await ensureBuiltInOptionLists(ctx);
    if (added > 0) revalidateForms(null);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
