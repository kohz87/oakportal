import { mapWithLimit } from "@/lib/async/map-with-limit";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { listCompanyFees } from "./list-company-fees";
import { listCompanyPeople } from "./list-company-people";

// Each company takes a few queries, so a batch of 25 must not take every database connection.
const COMPANIES_AT_ONCE = 5;

// What each company offers for these person and fee questions. People are read only when a person is asked for and fees only when a fee is.
// Empty when there is neither.
export async function loadCompanySources(ctx: Ctx, input: { companies: readonly { id: string; name: string }[]; questions: readonly Pick<CompanyQuestion, "type">[] }): Promise<CompanySource[]> {
  await requirePermission(ctx, "companies", "read");
  const asksPerson = input.questions.some((question) => question.type === "person");
  const asksFee = input.questions.some((question) => question.type === "fee");
  if (!asksPerson && !asksFee) return [];
  return mapWithLimit(input.companies, COMPANIES_AT_ONCE, async ({ id, name }): Promise<CompanySource> => {
    const listed = asksPerson ? await listCompanyPeople(ctx, id) : { people: [], contactsHidden: false };
    const fees = asksFee ? await listCompanyFees(ctx, id) : null;
    return { companyId: id, companyName: name, people: listed.people, contactsHidden: listed.contactsHidden, fees };
  });
}
