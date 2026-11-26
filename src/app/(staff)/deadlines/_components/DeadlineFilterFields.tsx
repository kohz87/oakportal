"use client";

import { Field, SelectInput, TextInput, useUrlFilter, type SelectOption } from "@/components/ui";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "All statuses" },
  { value: "OPEN", label: "Open" },
  { value: "COMPLETED", label: "Filed" },
  { value: "WAIVED", label: "Waived" },
  { value: "CANCELLED", label: "Cancelled" },
];

// A changed filter starts again from the first page and closes any open drawer.
const RESET = ["page", "deadline"] as const;

export interface DeadlineFilterFieldsProps {
  search: DeadlineSearch;
  companies: SelectOption[];
  owners: SelectOption[];
}

// The status, client, owner and date fields inside the Filters popover. Each applies on change.
export function DeadlineFilterFields({ search, companies, owners }: DeadlineFilterFieldsProps) {
  const setFilter = useUrlFilter();
  return (
    <>
      <Field label="Status">
        <SelectInput name="status" options={STATUS_OPTIONS} value={search.status ?? ""} onChange={(e) => setFilter("status", e.target.value, RESET)} />
      </Field>
      <Field label="Client">
        <SelectInput
          name="companyId"
          options={[{ value: "", label: "All clients" }, ...companies]}
          value={search.companyId ?? ""}
          onChange={(e) => setFilter("companyId", e.target.value, RESET)}
        />
      </Field>
      <Field label="Owner">
        <SelectInput
          name="ownerId"
          options={[{ value: "", label: "Anyone" }, ...owners]}
          value={search.ownerId ?? ""}
          onChange={(e) => setFilter("ownerId", e.target.value, RESET)}
        />
      </Field>
      <Field label="From">
        <TextInput type="date" name="from" value={search.from ?? ""} onChange={(e) => setFilter("from", e.target.value, RESET)} />
      </Field>
      <Field label="To">
        <TextInput type="date" name="to" value={search.to ?? ""} onChange={(e) => setFilter("to", e.target.value, RESET)} />
      </Field>
    </>
  );
}
