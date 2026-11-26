import type { OccurrenceFilter } from "@/server/billing/billing-types";

// The query string for a billing view, so the tabs, the filter form and the CSV export all carry the same filters.
export function billingParams(filter: OccurrenceFilter): URLSearchParams {
  const params = new URLSearchParams({ tab: filter.tab ?? "open" });
  if (filter.q) params.set("q", filter.q);
  if (filter.companyId) params.set("companyId", filter.companyId);
  if (filter.family) params.set("family", filter.family);
  if (filter.from) params.set("from", filter.from);
  if (filter.to) params.set("to", filter.to);
  return params;
}
