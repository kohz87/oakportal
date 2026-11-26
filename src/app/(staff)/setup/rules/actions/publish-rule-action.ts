"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { ValidationError } from "@/lib/errors";
import { publishRuleVersion } from "@/server/rules/publish-rule-version";
import type { ActionState } from "../../../_shared/action-result";
import { readFormText } from "../../../_shared/read-form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateRules } from "./revalidate-rules";

// Publishes the open draft as the rule's next version. Published versions are locked from then on.
export async function publishRuleAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const ruleId = readFormText(formData, "ruleId");
  try {
    const ctx = await requireCtx();
    const revision = Number(readFormText(formData, "expectedDraftRevision"));
    if (!Number.isInteger(revision) || revision < 1) {
      throw new ValidationError("The draft could not be published. Reload the page and try again.");
    }
    await publishRuleVersion(ctx, { ruleId, expectedDraftRevision: revision });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateRules(ruleId);
  return { ok: true };
}
