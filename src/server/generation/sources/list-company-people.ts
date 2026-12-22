import type { Ctx } from "@/lib/ctx/types";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { loadCompanyPeople } from "./load-company-people";

// A company's current people as the wizard lists them. Only what tells people apart leaves the server: two who share a name carry a masked
// ID number, else an e-mail, else an address; everyone else carries no detail.
export async function listCompanyPeople(ctx: Ctx, companyId: string): Promise<Pick<CompanySource, "companyName" | "people" | "contactsHidden">> {
  const { companyName, people, contactsHidden } = await loadCompanyPeople(ctx, companyId);
  const nameOf = (name: string) => name.trim().toLowerCase();
  return {
    companyName,
    contactsHidden,
    people: people.map(({ key, name, headings, corporate, detail }) => ({
      key,
      name,
      headings,
      corporate,
      detail: people.some((other) => other.key !== key && nameOf(other.name) === nameOf(name)) ? detail : "",
    })),
  };
}
