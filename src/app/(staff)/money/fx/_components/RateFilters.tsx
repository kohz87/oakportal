import { Button, FilterPopover, SelectInput, TextInput } from "@/components/ui";
import type { RateFilters as Filters } from "../_lib/parse-rate-filters";

const SOURCE_OPTIONS = [
  { value: "ALL", label: "All sources" },
  { value: "MANUAL", label: "Manual" },
  { value: "MAS_DAILY", label: "MAS daily" },
  { value: "MAS_MONTHLY", label: "MAS monthly" },
];

// A Filters button holding a plain GET form, so the filters live in the URL and the page stays a server component.
export function RateFilters({ filters }: { filters: Filters }) {
  const active = [filters.currency, filters.source !== "ALL" ? filters.source : "", filters.from, filters.to].filter(Boolean).length;
  return (
    <FilterPopover activeCount={active}>
      <form method="get" className="money-form" role="search" aria-label="Filter rates">
        <TextInput name="currency" aria-label="Currency" defaultValue={filters.currency} placeholder="Currency, for example USD" maxLength={3} />
        <SelectInput name="source" aria-label="Source" defaultValue={filters.source} options={SOURCE_OPTIONS} />
        <TextInput name="from" type="date" aria-label="From" defaultValue={filters.from} />
        <TextInput name="to" type="date" aria-label="To" defaultValue={filters.to} />
        <Button type="submit" variant="primary" size="sm">Apply</Button>
      </form>
    </FilterPopover>
  );
}
