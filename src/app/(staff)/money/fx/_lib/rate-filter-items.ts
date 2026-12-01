import type { ActiveFilterItem } from "@/components/ui";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { formatDate } from "@/lib/time/format";
import type { RateFilters } from "./parse-rate-filters";
import { rateFiltersHref } from "./rate-filters-href";
import { RATE_SOURCE_OPTIONS } from "./rate-source-options";

// One chip per rate filter that is on, each linking to the same list without it.
export function rateFilterItems(filters: RateFilters): ActiveFilterItem[] {
  const items: ActiveFilterItem[] = [];
  if (filters.currency) items.push({ key: "currency", label: "Currency: " + filters.currency, href: rateFiltersHref({ ...filters, currency: "" }) });
  if (filters.source !== "ALL") {
    const label = RATE_SOURCE_OPTIONS.find((option) => option.value === filters.source)?.label ?? filters.source;
    items.push({ key: "source", label: "Source: " + label, href: rateFiltersHref({ ...filters, source: "ALL" }) });
  }
  if (filters.from) items.push({ key: "from", label: "From " + formatDate(dayKeyToDbDate(filters.from)), href: rateFiltersHref({ ...filters, from: "" }) });
  if (filters.to) items.push({ key: "to", label: "To " + formatDate(dayKeyToDbDate(filters.to)), href: rateFiltersHref({ ...filters, to: "" }) });
  return items;
}
