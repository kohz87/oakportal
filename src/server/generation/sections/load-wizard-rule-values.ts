import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { batchQuestions } from "../sources/batch-questions";
import { checkCompanyAnswers } from "../sources/check-company-answers";
import { resolveCompanyAnswers } from "../sources/resolve-company-answers";
import { loadGenerationCompanies } from "../load-generation-companies";
import { startGenerationBatchSchema } from "../schemas";
import { loadBatchTemplates } from "./load-batch-templates";
import { loadRuleValues, type RuleValues } from "./load-rule-values";

const inputSchema = startGenerationBatchSchema.pick({ templateIds: true, companyIds: true, masterValues: true, companyAnswers: true, templateVersions: true });

// What the section rules read for each chosen company, so the wizard can show which sections each document will have before anything is
// made. Worked out just as when the batch starts. It gives back only the fields a rule tests, with ID numbers masked, and only to someone
// who may read the companies.
export async function loadWizardRuleValues(ctx: Ctx, input: unknown): Promise<RuleValues> {
  const args = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const companyIds = [...new Set(args.companyIds)];
  await loadGenerationCompanies(ctx, companyIds);
  const { templates } = await loadBatchTemplates(ctx, [...new Set(args.templateIds)].map((id) => ({ id, version: args.templateVersions[id] ?? null })));
  const { specs, questions } = batchQuestions(templates);
  const answers = await checkCompanyAnswers(ctx, { answers: args.companyAnswers, companyIds, questions });
  const companies = await Promise.all(companyIds.map(async (id) => ({ id, answers: (await resolveCompanyAnswers(ctx, { companyId: id, answers: answers[id] ?? {}, questions, since: new Date() })).values })));
  return loadRuleValues(ctx, { templates, specs, master: args.masterValues, companies });
}
