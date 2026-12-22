import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadGenerationCompanies } from "../load-generation-companies";
import type { startGenerationBatchSchema } from "../schemas";
import { batchQuestions } from "../sources/batch-questions";
import { checkCompanyAnswers } from "../sources/check-company-answers";
import { resolveCompanyAnswers } from "../sources/resolve-company-answers";
import { loadBatchTemplates } from "./load-batch-templates";

type WizardChoices = Pick<ReturnType<typeof startGenerationBatchSchema.parse>, "templateIds" | "companyIds" | "companyAnswers" | "templateVersions">;

// What the wizard's choices stand for before anything is made: the templates at the versions the page shows, their questions, and each
// company's own answers as they would print, ID numbers masked. Only for someone who may read templates and companies.
export async function resolveWizardAnswers(ctx: Ctx, args: WizardChoices) {
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const companyIds = [...new Set(args.companyIds)];
  await loadGenerationCompanies(ctx, companyIds);
  const { templates } = await loadBatchTemplates(ctx, [...new Set(args.templateIds)].map((id) => ({ id, version: args.templateVersions[id] ?? null })));
  const { specs, questions } = batchQuestions(templates);
  const answers = await checkCompanyAnswers(ctx, { answers: args.companyAnswers, companyIds, questions });
  const companies = await Promise.all(companyIds.map(async (id) => ({ id, answers: (await resolveCompanyAnswers(ctx, { companyId: id, answers: answers[id] ?? {}, questions, since: new Date() })).values })));
  return { templates, specs, questions, companies };
}
