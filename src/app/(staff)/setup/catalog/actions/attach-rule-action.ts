"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { attachVariantRule } from "@/server/catalog/attach-variant-rule";
import { loadRuleParameters } from "@/server/catalog/load-rule-parameters";
import { parseParameterDefaults } from "../_lib/parse-parameter-defaults";
import { readFormText } from "../../../_shared/read-form-text";
import { readParameterFields } from "../_lib/read-parameter-fields";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Attaches a deadline rule to a variant with the parameter defaults typed in the form.
export async function attachRuleAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const variantId = readFormText(formData, "variantId");
  const ruleId = readFormText(formData, "ruleId");
  try {
    const ctx = await requireCtx();
    const parameters = await loadRuleParameters(ctx, ruleId);
    await attachVariantRule(ctx, {
      variantId,
      ruleId,
      enabledByDefault: formData.get("enabledByDefault") === "on",
      parameterDefaults: parseParameterDefaults(parameters, readParameterFields(formData)),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/catalog");
  return { ok: true };
}
