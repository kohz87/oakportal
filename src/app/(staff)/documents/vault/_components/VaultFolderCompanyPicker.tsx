"use client";

import { Field, SelectInput, useUrlFilter } from "@/components/ui";

export interface VaultFolderCompanyPickerProps {
  companies: { value: string; label: string }[];
  value: string;
}

// Which client's folders to show. Applies as soon as it changes.
export function VaultFolderCompanyPicker({ companies, value }: VaultFolderCompanyPickerProps) {
  const setFilter = useUrlFilter();
  return (
    <Field label="Client">
      <SelectInput name="companyId" options={companies} value={value} onChange={(event) => setFilter("companyId", event.target.value)} />
    </Field>
  );
}
