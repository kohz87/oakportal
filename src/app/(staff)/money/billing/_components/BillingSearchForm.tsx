import { Button, SearchBox, SelectInput, type SelectOption } from "@/components/ui";

export interface BillingSearchFormProps {
  tab: string;
  q?: string;
  companyId?: string;
  companies: SelectOption[] | null;
}

// Search and company filter. A plain GET form, so it works without script.
export function BillingSearchForm({ tab, q, companyId, companies }: BillingSearchFormProps) {
  const options: SelectOption[] = [{ value: "", label: "All companies" }, ...(companies ?? [])];
  return (
    <form method="get" className="tools" role="search">
      <input type="hidden" name="tab" value={tab} />
      <SearchBox name="q" placeholder="Search company, service or fee line" defaultValue={q ?? ""} />
      {companies ? <SelectInput name="companyId" aria-label="Company" options={options} defaultValue={companyId ?? ""} /> : null}
      <Button type="submit">Apply</Button>
    </form>
  );
}
