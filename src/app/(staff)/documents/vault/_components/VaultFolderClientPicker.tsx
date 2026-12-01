"use client";

import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Field, useUrlFilter, type SelectOption } from "@/components/ui";

// Client folders ask which client first: choosing one puts it in the address (?companyId=), the same filter the queue uses.
export function VaultFolderClientPicker({ companies }: { companies: SelectOption[] }) {
  const setFilter = useUrlFilter();
  return (
    <Field label="Client">
      <CompanyPicker name="companyId" options={companies} value="" onChange={(id) => setFilter("companyId", id, ["folder"])} placeholder="Search for a client" />
    </Field>
  );
}
