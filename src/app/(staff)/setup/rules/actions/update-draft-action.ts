"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { ValidationError } from "@/lib/errors";
import { updateDraftVersion } from "@/server/rules/update-draft-version";
import type { ActionState } from "../../../_shared/action-result";
import { readFormText } from "../../../_shared/read-form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { parseDefinitionJson } from "./parse-definition-json";
import { revalidateRules } from "./revalidate-rules";

// Saves the open draft. The service checks the revision and the whole definition with zod.
export async function updateDraftAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const ruleId = readFormText(formData, "ruleId");
  try {
    const ctx = await requireCtx();
    const revision = Number(readFormText(formData, "expectedDraftRevision"));
    if (!Number.isInteger(revision) || revision < 1) {
      throw new ValidationError("The draft could not be saved. Reload the page and try again.");
    }
    const definition = parseDefinitionJson(readFormText(formData, "definitionJson"));
    await updateDraftVersion(ctx, { ruleId, expectedDraftRevision: revision, definition });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateRules(ruleId);
  return { ok: true };
}
