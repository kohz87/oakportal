import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { startGenerationBatchSchema } from "../schemas";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { listCompanyFees } from "./list-company-fees";
import { listCompanyPeople } from "./list-company-people";
import { batchQuestions } from "./batch-questions";
import { loadBatchTemplates } from "../sections/load-batch-templates";

const MAX_COMPANIES = 25;

// What each chosen company offers for the person and fee questions of the chosen templates (at the versions the page shows). People are read only when a person is asked for
// and fees only when a fee is. Empty when the templates ask for neither.
export async function loadCompanySources(ctx: Ctx, input: { templateIds: readonly string[]; companyIds: readonly string[]; templateVersions?: unknown }): Promise<CompanySource[]> {
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const versions = parseOrThrow(startGenerationBatchSchema.shape.templateVersions, input.templateVersions);
  const refs = [...new Set(input.templateIds)].slice(0, 20).map((id) => ({ id, version: versions[id] ?? null }));
  const { questions } = batchQuestions((await loadBatchTemplates(ctx, refs)).templates);
  const asksPerson = questions.some((question) => question.type === "person");
  const asksFee = questions.some((question) => question.type === "fee");
  if (!asksPerson && !asksFee) return [];
  const ids = [...new Set(input.companyIds)].slice(0, MAX_COMPANIES);
  const live = await getScopedDb(ctx).company.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, name: true } });
  const ordered = ids.flatMap((id) => live.filter((company) => company.id === id));
  return Promise.all(
    ordered.map(async (company) => {
      const listed = asksPerson ? await listCompanyPeople(ctx, company.id) : { people: [], contactsHidden: false };
      const fees = asksFee ? await listCompanyFees(ctx, company.id) : null;
      return {
        companyId: company.id,
        companyName: company.name,
        people: listed.people,
        contactsHidden: listed.contactsHidden,
        fees: fees && fees.map(({ id, label, service, family, fixed }) => ({ id, label, service, family, fixed })),
      };
    }),
  );
}
