"use client";

import { Field, SelectInput, useUrlFilter, type SelectOption } from "@/components/ui";
import type { VaultListParams } from "../_lib/read-vault-list-params";

export interface VaultFilterFieldsProps {
  params: VaultListParams;
  companies: SelectOption[];
  categories: SelectOption[];
}

// The selects inside the Filters popover. Each one applies as soon as it changes.
export function VaultFilterFields({ params, companies, categories }: VaultFilterFieldsProps) {
  const setFilter = useUrlFilter();
  return (
    <>
      <Field label="Category">
        <SelectInput
          name="category"
          options={[{ value: "", label: "All categories" }, ...categories]}
          value={params.category}
          onChange={(event) => setFilter("category", event.target.value)}
        />
      </Field>
      <Field label="Company">
        <SelectInput
          name="companyId"
          options={[{ value: "", label: "All companies" }, ...companies]}
          value={params.companyId}
          onChange={(event) => setFilter("companyId", event.target.value)}
        />
      </Field>
    </>
  );
}
