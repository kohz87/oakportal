import type { GeneratedFilters } from "./read-generated-filters";

// The list URL for a set of filters. Everything shown is kept in the link, so the back button works.
export function generatedListHref(filters: GeneratedFilters): string {
  const params = new URLSearchParams();
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  if (filters.batchId) params.set("batch", filters.batchId);
  const query = params.toString();
  return query ? "/documents/generated?" + query : "/documents/generated";
}

