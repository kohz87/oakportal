"use client";

import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, MoreMenu, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { OccurrenceFilter } from "@/server/billing/billing-types";

export interface BillingSearchFormProps {
  filter: OccurrenceFilter;
  companies: SelectOption[] | null;
  families: string[];
}

// The "..." menu on the card toolbar (the search box beside it is the page's own). Company, service family and the
// expected-date range sit in this menu; its form is a plain GET form, so the filters live in the URL.
export function BillingSearchForm({ filter, companies, families }: BillingSearchFormProps) {
  const familyOptions: SelectOption[] = [{ value: "", label: "All service families" }, ...families.map((name) => ({ value: name, label: name }))];
  return (
    <>
      <MoreMenu label="More filters">
        {() => (
          <form method="get" className="money-form" role="search">
            <input type="hidden" name="tab" value={filter.tab ?? "open"} />
            {filter.q ? <input type="hidden" name="q" value={filter.q} /> : null}
            {companies ? <CompanyPicker name="companyId" aria-label="Company" options={companies} defaultValue={filter.companyId ?? ""} emptyLabel="All companies" /> : null}
            <SelectInput name="family" aria-label="Service family" options={familyOptions} defaultValue={filter.family ?? ""} />
            <TextInput name="from" type="date" aria-label="Expected from" defaultValue={filter.from ?? ""} />
            <TextInput name="to" type="date" aria-label="Expected to" defaultValue={filter.to ?? ""} />
            <Button type="submit" variant="primary" size="sm">Apply</Button>
          </form>
        )}
      </MoreMenu>
    </>
  );
}
