"use client";

import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, Field, type SelectOption } from "@/components/ui";

export interface AgreementCompanyPickerProps {
  options: readonly SelectOption[];
  companyId?: string;
}

// Step one of a new agreement: pick the client. A plain GET form puts the company in the address, so the form below it loads that company's officers.
export function AgreementCompanyPicker({ options, companyId }: AgreementCompanyPickerProps) {
  return (
    <form method="get" className="money-form" aria-label="Choose the client">
      <Field label="Client">
        <CompanyPicker name="companyId" options={options} defaultValue={companyId} required placeholder="Search for the client" />
      </Field>
      <div className="acts">
        <Button type="submit" variant="primary">{companyId ? "Change client" : "Continue"}</Button>
      </div>
    </form>
  );
}
