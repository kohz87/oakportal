"use client";

import { Icon } from "@/components/ui";
import type { PickerCompany } from "../_lib/picker-types";

export interface CompanyPickerProps {
  companies: PickerCompany[];
  companyName: string | null;
  busy: boolean;
  onPick: (company: PickerCompany | null) => void;
}

const ADHOC = "No company (ad hoc signing)";

// The company for the envelope. Typing a name picks it; blank or "no company" means ad hoc. A saved draft can change company.
export function CompanyPicker({ companies, companyName, busy, onPick }: CompanyPickerProps) {
  function commit(value: string) {
    const typed = value.trim().toLowerCase();
    if (!typed || typed.startsWith("no company")) return onPick(null);
    const match = companies.find((company) => company.name.toLowerCase() === typed) ??
      companies.find((company) => company.name.toLowerCase().includes(typed));
    if (match) onPick(match);
  }
  const hint = companyName
    ? "Signers and folders come from this company"
    : "Ad hoc: not linked to any company. Pick signers from Contacts or by email";
  return (
    <label className="field cofield">
      Company
      <span className="esg-inline-center">
        <span className="filter esg-filter-wide">
          <Icon name="search" size={16} />
          <input
            key={companyName ?? "none"}
            list="esign-companies"
            aria-label="Company"
            placeholder="Search companies or choose ad hoc"
            disabled={busy}
            defaultValue={companyName ?? ADHOC}
            onBlur={(event) => commit(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commit(event.currentTarget.value);
              }
            }}
          />
        </span>
      </span>
      <datalist id="esign-companies">
        {companies.map((company) => (
          <option key={company.id} value={company.name} />
        ))}
        <option value={ADHOC} />
      </datalist>
      <span className="foot-note esg-plain">
        {hint}
      </span>
    </label>
  );
}
