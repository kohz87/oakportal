import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { startGenerationBatchSchema } from "../schemas";
import { loadRuleValues, type RuleValues } from "./load-rule-values";
import { resolveWizardAnswers } from "./resolve-wizard-answers";

const inputSchema = startGenerationBatchSchema.pick({ templateIds: true, companyIds: true, masterValues: true, companyAnswers: true, templateVersions: true });

// What the section rules read for each chosen company, so the wizard can show which sections each document will have before anything is
// made. Worked out just as when the batch starts. It gives back only the fields a rule tests, with ID numbers masked, and only to someone
// who may read the companies.
export async function loadWizardRuleValues(ctx: Ctx, input: unknown): Promise<RuleValues> {
  const args = parseOrThrow(inputSchema, input);
  const { templates, specs, companies } = await resolveWizardAnswers(ctx, args);
  return loadRuleValues(ctx, { templates, specs, master: args.masterValues, companies });
}
