import type { Ctx } from "@/lib/ctx/types";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { loadCompanyPeople } from "./load-company-people";

// A company's current people as the wizard lists them. Only what tells people apart leaves the server: two who share a name carry a masked
// ID number, else an e-mail, else an address; everyone else carries no detail. The company's contacts are left out for someone who may not read
// contacts.
export async function listCompanyPeople(ctx: Ctx, companyId: string): Promise<Pick<CompanySource, "companyName" | "people" | "contactsHidden">> {
  const { companyName, people: all, contactsHidden } = await loadCompanyPeople(ctx, companyId);
  const people = all.flatMap((person) => {
    const headings = person.headings.filter((heading) => !contactsHidden || heading !== "contacts");
    return headings.length > 0 ? [{ ...person, headings }] : [];
  });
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
