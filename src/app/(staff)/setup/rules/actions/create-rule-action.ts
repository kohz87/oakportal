"use server";

import { redirect } from "next/navigation";
import { setFlashMessage } from "@/lib/ui/set-flash-message";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createRule } from "@/server/rules/create-rule";
import { listRules } from "@/server/rules/list-rules";
import { DEADLINE_RULE_PRESET_CODES } from "@/lib/deadlines/presets/deadline-rule-presets";
import { ConflictError } from "@/lib/errors";
import { stageRulePreset } from "@/server/rules/stage-rule-preset";
import { chooseRuleCode } from "../_lib/choose-rule-code";
import { buildNewRuleDefinition } from "../_lib/build-new-rule-definition";
import type { ActionState } from "../../../_shared/action-result";
import { readFormText } from "../../../_shared/read-form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { codeConflict } from "./code-conflict";
import { readNewRuleValues } from "./read-new-rule-values";
import { revalidateRules } from "./revalidate-rules";
import { ruleIdFromResult } from "./rule-id-from-result";

// Creates a rule from scratch, or stages a reviewed preset as the rule's draft, then opens the rule.
export async function createRuleAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const startFrom = readFormText(formData, "startFrom");
  let ruleId: string | null = null;
  try {
    const ctx = await requireCtx();
    let result: unknown;
    if (startFrom === "SCRATCH") {
      const values = readNewRuleValues(formData);
      const existing = new Set((await listRules(ctx, { includeArchived: true })).map((rule) => rule.code));
      const choice = chooseRuleCode({ typed: readFormText(formData, "code"), derived: values.code, existing, presets: new Set<string>(DEADLINE_RULE_PRESET_CODES) });
      if ("conflict" in choice) return codeConflict(choice.conflict);
      try {
        result = await createRule(ctx, buildNewRuleDefinition({ ...values, code: choice.code }));
      } catch (err) {
        if (err instanceof ConflictError) return codeConflict("A deadline rule with this reference already exists. Use another reference.");
        throw err;
      }
    } else {
      result = await stageRulePreset(ctx, { presetCode: startFrom });
    }
    ruleId = ruleIdFromResult(result);
  } catch (err) {
    return mapActionError(err);
  }
  revalidateRules(ruleId ?? undefined);
  await setFlashMessage("rule-created");
  redirect(ruleId ? "/setup/rules/" + ruleId : "/setup/rules");
}
