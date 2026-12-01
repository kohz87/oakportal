"use client";

import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { dateRangeMessage } from "@/lib/validation/date-range-message";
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
  const fromValue = search.from ?? search.reversedRange?.from ?? "";
  const toValue = search.to ?? search.reversedRange?.to ?? "";
  const rangeMessage = dateRangeMessage(fromValue, toValue);
  return (
    <>
      <Field label="Status">
        <SelectInput name="status" options={STATUS_OPTIONS} value={search.status ?? ""} onChange={(e) => setFilter("status", e.target.value, RESET)} />
      </Field>
      <Field label="Client">
        <CompanyPicker name="companyId" options={companies} value={search.companyId ?? ""} onChange={(id) => setFilter("companyId", id, RESET)} emptyLabel="All clients" />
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
        <TextInput type="date" name="from" value={fromValue} onChange={(e) => setFilter("from", e.target.value, RESET)} />
      </Field>
      <Field label="To">
        <TextInput type="date" name="to" value={toValue} aria-invalid={rangeMessage ? true : undefined} onChange={(e) => setFilter("to", e.target.value, RESET)} />
        {rangeMessage ? <p className="form-error" role="alert">{rangeMessage}</p> : null}
      </Field>
    </>
  );
}
