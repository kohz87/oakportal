import { COUNTRIES } from "./countries";
import { COUNTRY_ALIASES } from "./country-aliases";

const BY_NAME = new Map(COUNTRIES.map((country) => [country.toLowerCase(), country]));
const BY_ALIAS = new Map(Object.entries(COUNTRY_ALIASES).flatMap(([country, aliases]) => aliases.map((alias) => [alias, country] as const)));

// The country a free-text nationality stands for: "Singaporean", "singapore citizen" and "Singapore" are all "Singapore".
// Text that is already a country name comes back as that country. Text that matches nothing (or is blank) gives null,
// so a person decides rather than the program guessing.
export function mapNationalityToCountry(text: string | null | undefined): string | null {
  const key = (text ?? "").toLowerCase().replace(/\s+/g, " ").replace(/[.,]+$/, "").trim();
  if (!key) return null;
  return BY_NAME.get(key) ?? BY_ALIAS.get(key) ?? null;
}
