"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { discardPartialDraft } from "@/server/templates/discard-partial-draft";
import { actionErrorState } from "../../../_lib/action-error-state";
import type { TemplateActionState } from "../../../_lib/template-action-state";

// Drops the unpublished draft of a section; the published wording stays as it is.
export async function discardSectionDraftAction(id: string): Promise<TemplateActionState> {
  try {
    await discardPartialDraft(await requireCtx(), id);
  } catch (err) {
    return actionErrorState(err);
  }
  revalidatePath("/setup/sections/" + id);
  return { ok: true };
}
