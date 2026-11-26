import { Button, SearchBox, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { OccurrenceFilter } from "@/server/billing/billing-types";

export interface BillingSearchFormProps {
  filter: OccurrenceFilter;
  companies: SelectOption[] | null;
  families: string[];
}

// Search, company, service family and date range. A plain GET form, so the filters live in the URL and it works
// without script.
export function BillingSearchForm({ filter, companies, families }: BillingSearchFormProps) {
  const companyOptions: SelectOption[] = [{ value: "", label: "All companies" }, ...(companies ?? [])];
  const familyOptions: SelectOption[] = [{ value: "", label: "All service families" }, ...families.map((name) => ({ value: name, label: name }))];
  return (
    <form method="get" className="tools" role="search">
      <input type="hidden" name="tab" value={filter.tab ?? "open"} />
      <SearchBox name="q" placeholder="Search company, service or fee line" defaultValue={filter.q ?? ""} />
      {companies ? <SelectInput name="companyId" aria-label="Company" options={companyOptions} defaultValue={filter.companyId ?? ""} /> : null}
      <SelectInput name="family" aria-label="Service family" options={familyOptions} defaultValue={filter.family ?? ""} />
      <TextInput name="from" type="date" aria-label="Expected from" defaultValue={filter.from ?? ""} />
      <TextInput name="to" type="date" aria-label="Expected to" defaultValue={filter.to ?? ""} />
      <Button type="submit">Apply</Button>
    </form>
  );
}
