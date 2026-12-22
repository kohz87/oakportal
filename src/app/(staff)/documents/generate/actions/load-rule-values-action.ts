"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import type { RuleValues } from "@/server/generation/sections/load-rule-values";
import { loadWizardRuleValues } from "@/server/generation/sections/load-wizard-rule-values";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

export interface RuleValuesInput {
  templateIds: string[];
  companyIds: string[];
  /** Only the shared answers a company record depends on (the year end). */
  masterValues: Record<string, string>;
  /** Only the person and fee answers a rule tests. */
  companyAnswers: CompanyAnswers;
  templateVersions: Record<string, number>;
}

// What the sections' rules read for each chosen company, from its record and its own answers.
export async function loadRuleValuesAction(input: RuleValuesInput): Promise<ActionResult<{ values: RuleValues }>> {
  try {
    return { ok: true, values: await loadWizardRuleValues(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
