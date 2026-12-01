import type { RateFilters } from "./parse-rate-filters";

// The exchange rates address for these filters; blank filters and "All sources" are left out.
export function rateFiltersHref(filters: Pick<RateFilters, "currency" | "source" | "from" | "to">): string {
  const params = new URLSearchParams();
  if (filters.currency) params.set("currency", filters.currency);
  if (filters.source !== "ALL") params.set("source", filters.source);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  const query = params.toString();
  return query ? "/money/fx?" + query : "/money/fx";
}
