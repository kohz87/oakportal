"use client";

import { Chip } from "@/components/ui/Chip";
import type { WizardCompany } from "../_lib/wizard-types";

export interface SelectedCompanyChipsProps {
  companies: WizardCompany[];
  onRemove: (id: string) => void;
}

// The chosen companies as removable chips, so a company picked on another page is still in view. Renders nothing when none is chosen.
export function SelectedCompanyChips({ companies, onRemove }: SelectedCompanyChipsProps) {
  if (companies.length === 0) return null;
  return (
    <div className="chip-row" role="group" aria-label="Chosen companies">
      {companies.map((company) => (
        <Chip key={company.id} selected aria-label={"Remove " + company.name} onClick={() => onRemove(company.id)}>
          {company.name} <span aria-hidden="true">×</span>
        </Chip>
      ))}
    </div>
  );
}
