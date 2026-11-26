import type { CompanyListFilters } from "./company-types";

// The list URL for a set of filters. Empty filters are left out of the query string.
export function buildCompaniesHref(filters: CompanyListFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.stage) params.set("stage", filters.stage.toLowerCase());
  if (filters.mine) params.set("owner", "me");
  const query = params.toString();
  return query ? `/companies?${query}` : "/companies";
}
