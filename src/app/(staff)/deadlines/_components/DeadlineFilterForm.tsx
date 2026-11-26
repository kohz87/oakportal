import { Button, Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "All statuses" },
  { value: "OPEN", label: "Open" },
  { value: "COMPLETED", label: "Filed" },
  { value: "WAIVED", label: "Waived" },
  { value: "CANCELLED", label: "Cancelled" },
];

export interface DeadlineFilterFormProps {
  search: DeadlineSearch;
  companies: SelectOption[];
  owners: SelectOption[];
}

// Plain GET form: the filters live in the address bar, so a filtered view can be bookmarked and shared.
export function DeadlineFilterForm({ search, companies, owners }: DeadlineFilterFormProps) {
  return (
    <form method="get" action="/deadlines" className="work-filter">
      <input type="hidden" name="view" value={search.view} />
      <Field label="Status">
        <SelectInput name="status" options={STATUS_OPTIONS} defaultValue={search.status ?? ""} />
      </Field>
      <Field label="Client">
        <SelectInput name="companyId" options={[{ value: "", label: "All clients" }, ...companies]} defaultValue={search.companyId ?? ""} />
      </Field>
      <Field label="Owner">
        <SelectInput name="ownerId" options={[{ value: "", label: "Anyone" }, ...owners]} defaultValue={search.ownerId ?? ""} />
      </Field>
      <Field label="From">
        <TextInput type="date" name="from" defaultValue={search.from ?? ""} />
      </Field>
      <Field label="To">
        <TextInput type="date" name="to" defaultValue={search.to ?? ""} />
      </Field>
      <Button type="submit">Apply</Button>
    </form>
  );
}
