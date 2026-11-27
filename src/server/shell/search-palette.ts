import type { SearchExtraItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { listCompanies } from "@/server/companies/list-companies";
import { listContacts } from "@/server/contacts/list-contacts";
import { noneWithoutPermission } from "./none-without-permission";

const PER_KIND = 6;

// Clients and people whose names (or, for people, email or phone; never an ID number) match the typed text, for the search palette.
// Uses the same list services as the Companies and Contacts pages, so their permission checks and scoping apply.
export async function searchPalette(ctx: Ctx, query: string): Promise<SearchExtraItem[]> {
  const search = query.trim().slice(0, 100);
  if (search === "") return [];
  const [companies, contacts] = await Promise.all([
    noneWithoutPermission(async () => (await listCompanies(ctx, { search, limit: PER_KIND })).rows),
    noneWithoutPermission(() => listContacts(ctx, { search, limit: PER_KIND })),
  ]);
  return [
    ...companies.slice(0, PER_KIND).map((row) => ({
      id: "company-" + row.id,
      label: row.name,
      href: "/companies/" + row.id,
      hint: "Company",
    })),
    ...contacts.slice(0, PER_KIND).map((row) => ({
      id: "contact-" + row.id,
      label: row.fullName || row.corporateName || "Contact",
      href: "/contacts/" + row.id,
      hint: "Contact",
    })),
  ];
}
