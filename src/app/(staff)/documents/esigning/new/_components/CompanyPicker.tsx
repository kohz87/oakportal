"use client";

import { CompanyPicker as TypeAheadCompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Field } from "@/components/ui";
import type { PickerCompany } from "../_lib/picker-types";

export interface CompanyPickerProps {
  /** The first few companies the page loaded; typing finds the rest on the server. */
  companies: PickerCompany[];
  companyId: string | null;
  companyName: string | null;
  busy: boolean;
  onPick: (company: PickerCompany | null) => void;
}

const ADHOC = "No company (ad hoc signing)";

// The company for the envelope. Typing finds any company (no list is cut); only picking "no company" means ad hoc
// (emptying the box changes nothing). A saved draft can change company.
export function CompanyPicker({ companies, companyId, companyName, busy, onPick }: CompanyPickerProps) {
  const options = [...companies.map((company) => ({ value: company.id, label: company.name }))];
  if (companyId && companyName && !options.some((option) => option.value === companyId)) options.unshift({ value: companyId, label: companyName });
  const hint = companyName
    ? "Signers and folders come from this company"
    : "Ad hoc: not linked to any company. Pick signers from Contacts or by email";
  return (
    <div className="cofield">
      <Field label="Search companies">
        <TypeAheadCompanyPicker
          name="companyId"
          options={options}
          value={companyId ?? ""}
          emptyLabel={ADHOC}
          clearOnEmpty={false}
          disabled={busy}
          onChange={(id, label) => onPick(id ? { id, name: label ?? "" } : null)}
        />
      </Field>
      <span className="foot-note esg-plain">{hint}</span>
    </div>
  );
}
