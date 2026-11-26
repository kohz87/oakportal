"use server";

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createRule } from "@/server/rules/create-rule";
import { stageRulePreset } from "@/server/rules/stage-rule-preset";
import { buildNewRuleDefinition } from "../_lib/build-new-rule-definition";
import type { ActionState } from "../../../_shared/action-result";
import { readFormText } from "../../../_shared/read-form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { readNewRuleValues } from "./read-new-rule-values";
import { revalidateRules } from "./revalidate-rules";
import { ruleIdFromResult } from "./rule-id-from-result";

// Creates a rule from scratch, or stages a reviewed preset as the rule's draft, then opens the rule.
export async function createRuleAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const startFrom = readFormText(formData, "startFrom");
  let ruleId: string | null = null;
  try {
    const ctx = await requireCtx();
    const result = startFrom === "SCRATCH"
      ? await createRule(ctx, buildNewRuleDefinition(readNewRuleValues(formData)))
      : await stageRulePreset(ctx, { presetCode: startFrom });
    ruleId = ruleIdFromResult(result);
  } catch (err) {
    return mapActionError(err);
  }
  revalidateRules(ruleId ?? undefined);
  redirect(ruleId ? "/setup/rules/" + ruleId : "/setup/rules");
}
