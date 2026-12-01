import type { RateFilters } from "./parse-rate-filters";

// The exchange rates address for these filters; blank filters, "All sources" and the all-rates view are left out.
export function rateFiltersHref(filters: Pick<RateFilters, "currency" | "source" | "from" | "to"> & Partial<Pick<RateFilters, "q" | "view">>): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.view === "latest") params.set("view", "latest");
  if (filters.currency) params.set("currency", filters.currency);
  if (filters.source !== "ALL") params.set("source", filters.source);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  const query = params.toString();
  return query ? "/money/fx?" + query : "/money/fx";
}
