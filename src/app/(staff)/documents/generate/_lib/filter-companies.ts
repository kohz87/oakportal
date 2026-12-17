import type { WizardCompany } from "./wizard-types";

// The companies a search and a "selected only" view show, in their order. The search matches name or UEN, without case and spaces at
// the ends; a blank search matches all.
export function filterCompanies(companies: readonly WizardCompany[], query: string, selectedIds: readonly string[], selectedOnly: boolean): WizardCompany[] {
  const needle = query.trim().toLowerCase();
  const selected = new Set(selectedIds);
  return companies.filter((company) => {
    if (selectedOnly && !selected.has(company.id)) return false;
    if (!needle) return true;
    return company.name.toLowerCase().includes(needle) || company.uen.toLowerCase().includes(needle);
  });
}
