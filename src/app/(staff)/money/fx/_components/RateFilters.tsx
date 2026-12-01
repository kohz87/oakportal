"use client";

import { Button, DateRangeFields, FilterPopover, SelectInput, TextInput } from "@/components/ui";
import type { RateFilters as Filters } from "../_lib/parse-rate-filters";
import { rateFilterItems } from "../_lib/rate-filter-items";
import { RATE_SOURCE_OPTIONS } from "../_lib/rate-source-options";

// The labelled Filters button, with how many filters are on. Its card holds a plain GET filter form, so the filters live in
// the URL and the page stays a server component; they show as chips above the table.
export function RateFilters({ filters }: { filters: Filters }) {
  return (
    <FilterPopover activeCount={rateFilterItems(filters).length} align="right">
      <form method="get" className="money-form" role="search" aria-label="Filter rates">
        <TextInput name="currency" aria-label="Currency" defaultValue={filters.currency} placeholder="Currency, for example USD" maxLength={3} />
        <SelectInput name="source" aria-label="Source" defaultValue={filters.source} options={RATE_SOURCE_OPTIONS} />
        <DateRangeFields fromName="from" toName="to" fromLabel="From" toLabel="To" defaultFrom={filters.from} defaultTo={filters.to} />
        <Button type="submit" variant="primary" size="sm">Apply</Button>
      </form>
    </FilterPopover>
  );
}
