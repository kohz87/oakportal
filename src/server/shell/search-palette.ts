import type { SearchExtraItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { noneWithoutPermission } from "./none-without-permission";
import { paletteCompanies } from "./palette-companies";
import { paletteContacts } from "./palette-contacts";

const PER_KIND = 6;

// Clients and people whose names (or, for people, email or phone; never an ID number) match the typed text, for the search palette.
// Names that contain the text come first; the ranking and the 6-per-kind limit happen in the database queries.
// Each query checks the same permission and workspace scope as the Companies and Contacts pages.
export async function searchPalette(ctx: Ctx, query: string): Promise<SearchExtraItem[]> {
  const search = query.trim().slice(0, 100);
  if (search === "") return [];
  const [companies, contacts] = await Promise.all([
    noneWithoutPermission(() => paletteCompanies(ctx, search, PER_KIND)),
    noneWithoutPermission(() => paletteContacts(ctx, search, PER_KIND)),
  ]);
  return [
    ...companies.map((row) => ({ id: "company-" + row.id, label: row.name, href: "/companies/" + row.id, hint: "Company" })),
    ...contacts.map((row) => ({
      id: "contact-" + row.id,
      label: row.fullName || row.corporateName || "Contact",
      href: "/contacts/" + row.id,
      hint: "Contact",
    })),
  ];
}
