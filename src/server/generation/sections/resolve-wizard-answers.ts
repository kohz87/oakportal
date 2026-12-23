import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { loadGenerationCompanies } from "../load-generation-companies";
import type { startGenerationBatchSchema } from "../schemas";
import { batchQuestions } from "../sources/batch-questions";
import { changeableRecordKeys } from "../sources/changeable-record-keys";
import { checkCompanyAnswers } from "../sources/check-company-answers";
import { resolveCompanyAnswers } from "../sources/resolve-company-answers";
import { loadBatchTemplates } from "./load-batch-templates";

type WizardChoices = Pick<ReturnType<typeof startGenerationBatchSchema.parse>, "templateIds" | "companyIds" | "companyAnswers" | "templateVersions">;

// What the wizard's choices stand for before anything is made: the templates at the versions the page shows, their questions, and each
// company's own answers and changed record values (record) as they would print, ID numbers masked. A changed
// value of a field that no template prints any more (its Word file was replaced while the page was open) is left out: nothing is made here, and
// starting the batch refuses it. Only for someone who may read templates and companies.
export async function resolveWizardAnswers(ctx: Ctx, args: WizardChoices) {
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const companyIds = [...new Set(args.companyIds)];
  await loadGenerationCompanies(ctx, companyIds);
  const { templates } = await loadBatchTemplates(ctx, [...new Set(args.templateIds)].map((id) => ({ id, version: args.templateVersions[id] ?? null })));
  const { specs, questions } = batchQuestions(templates);
  const recordKeys = new Set([...(await changeableRecordKeys(templates, args.companyAnswers)).values()].flatMap((keys) => [...keys]));
  const given = Object.fromEntries(Object.entries(args.companyAnswers).map(([id, own]) => [id, Object.fromEntries(Object.entries(own).filter(([key]) => !isCompanyDerivedKey(key) || recordKeys.has(key)))]));
  const answers = await checkCompanyAnswers(ctx, { answers: given, companyIds, questions, recordKeys });
  const companies = await Promise.all(companyIds.map(async (id) => {
    const { values, record } = await resolveCompanyAnswers(ctx, { companyId: id, answers: answers[id] ?? {}, questions, since: new Date() });
    return { id, answers: values, record: record.values };
  }));
  return { templates, specs, questions, companies };
}
