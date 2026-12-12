import type { AgreementListFilters } from "./parse-agreement-filters";

// The agreements list address for a search and filters. Only the values that are set appear in it.
export function agreementsListHref(filters: AgreementListFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.renewing) params.set("renewing", "soon");
  const query = params.toString();
  return query ? "/money/agreements?" + query : "/money/agreements";
}
