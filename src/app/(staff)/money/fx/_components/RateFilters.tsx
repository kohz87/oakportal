import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import type { RateFilters as Filters } from "../_lib/parse-rate-filters";

const SOURCE_OPTIONS = [
  { value: "ALL", label: "All sources" },
  { value: "MANUAL", label: "Manual" },
  { value: "MAS_DAILY", label: "MAS daily" },
  { value: "MAS_MONTHLY", label: "MAS monthly" },
];

// A plain GET form, so the filters live in the URL and the page stays a server component.
export function RateFilters({ filters }: { filters: Filters }) {
  return (
    <form method="get" className="tools" role="search" aria-label="Filter rates">
      <Field label="Currency">
        <TextInput name="currency" defaultValue={filters.currency} placeholder="USD" maxLength={3} />
      </Field>
      <Field label="Source">
        <SelectInput name="source" defaultValue={filters.source} options={SOURCE_OPTIONS} />
      </Field>
      <Field label="From">
        <TextInput name="from" type="date" defaultValue={filters.from} />
      </Field>
      <Field label="To">
        <TextInput name="to" type="date" defaultValue={filters.to} />
      </Field>
      <Button type="submit">Apply</Button>
    </form>
  );
}
