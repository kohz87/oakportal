"use client";

import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, DateRangeFields, FilterPopover, SelectInput, type SelectOption } from "@/components/ui";
import type { OccurrenceFilter } from "@/server/billing/billing-types";

export interface BillingSearchFormProps {
  filter: OccurrenceFilter;
  companies: SelectOption[] | null;
  families: string[];
}

// The labelled Filters button on the card toolbar, with how many filters are on (the search box beside it is the page's
// own). Company, service family and the expected-date range sit in its card; its form is a plain GET form, so the filters
// live in the URL and show as chips under the toolbar.
export function BillingSearchForm({ filter, companies, families }: BillingSearchFormProps) {
  const familyOptions: SelectOption[] = [{ value: "", label: "All service families" }, ...families.map((name) => ({ value: name, label: name }))];
  // The top-bar company has its own chip, so it is not counted here.
  const activeCount = [filter.family, filter.from, filter.to].filter(Boolean).length;
  return (
    <FilterPopover activeCount={activeCount} align="right">
      <form method="get" className="money-form" role="search">
        <input type="hidden" name="tab" value={filter.tab ?? "open"} />
        {filter.q ? <input type="hidden" name="q" value={filter.q} /> : null}
        {companies ? <CompanyPicker name="companyId" aria-label="Company" options={companies} defaultValue={filter.companyId ?? ""} emptyLabel="All companies" /> : null}
        <SelectInput name="family" aria-label="Service family" options={familyOptions} defaultValue={filter.family ?? ""} />
        <DateRangeFields fromName="from" toName="to" fromLabel="Expected from" toLabel="Expected to" defaultFrom={filter.from ?? ""} defaultTo={filter.to ?? ""} />
        <Button type="submit" variant="primary" size="sm">Apply</Button>
      </form>
    </FilterPopover>
  );
}
