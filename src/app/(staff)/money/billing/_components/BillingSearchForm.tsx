import { Button, FilterPopover, InlineSearch, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { OccurrenceFilter } from "@/server/billing/billing-types";

export interface BillingSearchFormProps {
  filter: OccurrenceFilter;
  companies: SelectOption[] | null;
  families: string[];
}

// The card toolbar's left side: the search box (Enter applies it) and a Filters button holding company, service
// family and the expected-date range. The filter form is a plain GET form, so the filters live in the URL.
export function BillingSearchForm({ filter, companies, families }: BillingSearchFormProps) {
  const companyOptions: SelectOption[] = [{ value: "", label: "All companies" }, ...(companies ?? [])];
  const familyOptions: SelectOption[] = [{ value: "", label: "All service families" }, ...families.map((name) => ({ value: name, label: name }))];
  const active = [filter.companyId, filter.family, filter.from, filter.to].filter(Boolean).length;
  return (
    <>
      <InlineSearch placeholder="Search company or fee line" />
      <FilterPopover activeCount={active}>
        <form method="get" className="money-form" role="search">
          <input type="hidden" name="tab" value={filter.tab ?? "open"} />
          {filter.q ? <input type="hidden" name="q" value={filter.q} /> : null}
          {companies ? <SelectInput name="companyId" aria-label="Company" options={companyOptions} defaultValue={filter.companyId ?? ""} /> : null}
          <SelectInput name="family" aria-label="Service family" options={familyOptions} defaultValue={filter.family ?? ""} />
          <TextInput name="from" type="date" aria-label="Expected from" defaultValue={filter.from ?? ""} />
          <TextInput name="to" type="date" aria-label="Expected to" defaultValue={filter.to ?? ""} />
          <Button type="submit" variant="primary" size="sm">Apply</Button>
        </form>
      </FilterPopover>
    </>
  );
}
