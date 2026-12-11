import type { ServicesSearch } from "./services-search";

const STATUS_LABELS = { paused: "Paused", ended: "Ended", all: "All statuses" } as const;

// The status view and the family that narrow the services list, in plain words, for an empty list to name. Active is the default and Archived is a view of its own, so neither is a filter.
export function serviceFilterLabels(search: ServicesSearch): string[] {
  return [...(search.status && search.status !== "active" && search.status !== "archived" ? ["Status: " + STATUS_LABELS[search.status]] : []), ...(search.family ? ["Family: " + search.family] : [])];
}
