"use client";

import { Chip } from "@/components/ui/Chip";
export interface SelectedCompanyChipsProps {
  /** What is chosen; the name is the chip, and it is read out as "Remove <name>". */
  companies: { id: string; name: string }[];
  onRemove: (id: string) => void;
  /** What a screen reader hears for the group, such as "Chosen templates". */
  label?: string;
}

// The chosen companies (or templates) as removable chips, so a company picked on another page is still in view. Renders nothing when none is chosen.
export function SelectedCompanyChips({ companies, onRemove, label = "Chosen companies" }: SelectedCompanyChipsProps) {
  if (companies.length === 0) return null;
  return (
    <div className="chip-row" role="group" aria-label={label}>
      {companies.map((company) => (
        <Chip key={company.id} selected aria-label={"Remove " + company.name} onClick={() => onRemove(company.id)}>
          {company.name} <span aria-hidden="true">×</span>
        </Chip>
      ))}
    </div>
  );
}
