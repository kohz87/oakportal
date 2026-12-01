import type { CompanyOption } from "./types";

// Companies A to Z by name (ignoring capitals), so the company selector lists them in an order a person can scan.
export function sortCompanyOptions(companies: readonly CompanyOption[]): CompanyOption[] {
  return [...companies].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }) || a.id.localeCompare(b.id));
}
