"use client";

import { Field, SelectInput, useUrlFilter, type SelectOption } from "@/components/ui";
import type { TaskListFilters } from "../_lib/read-task-list-filters";

export interface TaskFilterFieldsProps {
  filters: TaskListFilters;
  companies: SelectOption[] | null;
  owners: SelectOption[];
}

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Any status" },
  { value: "NOT_STARTED", label: "Not started" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "PAUSED", label: "Paused" },
  { value: "WAITING_ON_CLIENT", label: "Waiting on client" },
  { value: "FAILED", label: "Failed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const QUICK_OPTIONS: SelectOption[] = [
  { value: "", label: "All tasks" },
  { value: "mine", label: "Owned by me" },
  { value: "dueThisWeek", label: "Due this week" },
  { value: "waitingOnClient", label: "Waiting on client" },
  { value: "overdue", label: "Overdue" },
];

// The selects inside the "..." filters menu. Each one applies as soon as it changes.
export function TaskFilterFields({ filters, companies, owners }: TaskFilterFieldsProps) {
  const setFilter = useUrlFilter();
  return (
    <>
      <Field label="Show">
        <SelectInput name="quick" options={QUICK_OPTIONS} value={filters.quick ?? ""} onChange={(e) => setFilter("quick", e.target.value)} />
      </Field>
      <Field label="Status">
        <SelectInput name="status" options={STATUS_OPTIONS} value={filters.status ?? ""} onChange={(e) => setFilter("status", e.target.value)} />
      </Field>
      {companies ? (
        <Field label="Company">
          <SelectInput
            name="company"
            options={[{ value: "", label: "Any company" }, ...companies]}
            value={filters.companyId ?? ""}
            onChange={(e) => setFilter("company", e.target.value)}
          />
        </Field>
      ) : null}
      <Field label="Owner">
        <SelectInput
          name="owner"
          options={[{ value: "", label: "Anyone" }, ...owners]}
          value={filters.ownerId ?? ""}
          onChange={(e) => setFilter("owner", e.target.value)}
        />
      </Field>
    </>
  );
}
