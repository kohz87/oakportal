"use client";

import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { NO_OWNER } from "@/lib/deadlines/no-owner";
import { dateRangeMessage } from "@/lib/validation/date-range-message";
import { DateInput, Field, SelectInput, type SelectOption, useUrlFilter } from "@/components/ui";
import { clearCompanyScopeHref } from "../../_shared/clear-company-scope-href";
import { deadlineHref } from "../_lib/deadline-href";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { STATUS_LABELS } from "../_lib/status-labels";

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "All statuses" },
  { value: "OPEN", label: STATUS_LABELS.OPEN },
  { value: "COMPLETED", label: STATUS_LABELS.COMPLETED },
  { value: "WAIVED", label: STATUS_LABELS.WAIVED },
  { value: "CANCELLED", label: STATUS_LABELS.CANCELLED },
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
        <CompanyPicker
          name="companyId"
          options={companies}
          value={search.companyId ?? ""}
          onChange={(id) => {
            // With no client on the page there is no header company to clear, so no reload.
            if (id || !search.companyId) setFilter("companyId", id, RESET);
            // "All clients" also clears the header company (a full page load, through the route that clears it); otherwise the page falls back to it.
            else window.location.assign(clearCompanyScopeHref(deadlineHref(search, { companyId: undefined, page: 1, deadline: undefined })));
          }}
          emptyLabel="All clients"
          clearOnEmpty={false}
        />
      </Field>
      <Field label="Owner">
        <SelectInput
          name="ownerId"
          options={[{ value: "", label: "Anyone" }, { value: NO_OWNER, label: "No owner" }, ...owners]}
          value={search.ownerId ?? ""}
          onChange={(e) => setFilter("ownerId", e.target.value, RESET)}
        />
      </Field>
      <Field label="From">
        <DateInput name="from" value={fromValue} onChange={(e) => setFilter("from", e.target.value, RESET)} />
      </Field>
      <Field label="To">
        <DateInput name="to" value={toValue} aria-invalid={rangeMessage ? true : undefined} onChange={(e) => setFilter("to", e.target.value, RESET)} />
        {rangeMessage ? <p className="form-error" role="alert">{rangeMessage}</p> : null}
      </Field>
    </>
  );
}
