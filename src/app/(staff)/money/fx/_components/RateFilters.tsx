"use client";

import { Button, DateRangeFields, FilterPopover, SelectInput } from "@/components/ui";
import { CURRENCY_OPTIONS } from "../_lib/currency-options";
import type { RateFilters as Filters } from "../_lib/parse-rate-filters";
import { rateFilterItems } from "../_lib/rate-filter-items";
import { RATE_SOURCE_OPTIONS } from "../_lib/rate-source-options";

// The labelled Filters button, with how many filters are on. Its card holds a plain GET filter form, so the filters live in
// the URL and the page stays a server component; they show as chips above the table.
export function RateFilters({ filters }: { filters: Filters }) {
  return (
    <FilterPopover activeCount={rateFilterItems(filters).length} align="right">
      <form method="get" className="money-form" role="search" aria-label="Filter rates">
        {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
        {filters.view === "latest" ? <input type="hidden" name="view" value="latest" /> : null}
        <SelectInput name="currency" aria-label="Currency" defaultValue={filters.currency} options={[{ value: "", label: "All currencies" }, ...(filters.currency && !CURRENCY_OPTIONS.some((option) => typeof option !== "string" && option.value === filters.currency) ? [filters.currency] : []), ...CURRENCY_OPTIONS]} />
        <SelectInput name="source" aria-label="Source" defaultValue={filters.source} options={RATE_SOURCE_OPTIONS} />
        <DateRangeFields fromName="from" toName="to" fromLabel="From" toLabel="To" defaultFrom={filters.from} defaultTo={filters.to} />
        <Button type="submit" variant="primary" size="sm">Apply</Button>
      </form>
    </FilterPopover>
  );
}
