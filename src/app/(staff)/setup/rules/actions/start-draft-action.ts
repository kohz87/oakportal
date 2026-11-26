"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { createDraftVersion } from "@/server/rules/create-draft-version";
import type { ActionState } from "../../../_shared/action-result";
import { readFormText } from "../../../_shared/read-form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateRules } from "./revalidate-rules";

// Opens a draft of a rule by copying its published version.
export async function startDraftAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const ruleId = readFormText(formData, "ruleId");
  try {
    const ctx = await requireCtx();
    await createDraftVersion(ctx, { ruleId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateRules(ruleId);
  return { ok: true };
}
