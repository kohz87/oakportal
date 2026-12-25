import type { WizardCompany } from "./wizard-types";

// The companies a search shows, in their order. It matches name or UEN, without case and spaces at the ends; a blank search matches all.
export function filterCompanies(companies: readonly WizardCompany[], query: string): WizardCompany[] {
  const needle = query.trim().toLowerCase();
  return companies.filter((company) => !needle || company.name.toLowerCase().includes(needle) || company.uen.toLowerCase().includes(needle));
}
