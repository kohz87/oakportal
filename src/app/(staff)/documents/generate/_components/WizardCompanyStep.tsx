"use client";

import { Card, EmptyState, SearchBox } from "@/components/ui";
import type { WizardCompany } from "../_lib/wizard-types";

export interface WizardCompanyStepProps {
  companies: WizardCompany[];
  selectedIds: string[];
  query: string;
  onToggle: (id: string) => void;
  onQuery: (query: string) => void;
}

// Step 2: pick one or more companies. Every chosen template is drafted for each chosen company.
export function WizardCompanyStep({ companies, selectedIds, query, onToggle, onQuery }: WizardCompanyStepProps) {
  const term = query.trim().toLowerCase();
  const visible = companies.filter((company) => term === "" || company.name.toLowerCase().includes(term));
  return (
    <Card title="Companies" subtitle={selectedIds.length + " selected"}>
      <div className="tools">
        <SearchBox placeholder="Search companies" value={query} onChange={(event) => onQuery(event.target.value)} />
      </div>
      {visible.length === 0 ? (
        <EmptyState title="No companies match" description="Try another search." />
      ) : (
        <div className="list">
          {visible.map((company) => (
            <label key={company.id} className="li" style={{ cursor: "pointer" }}>
              <span className="a">
                <b>{company.name}</b>
                <span>UEN {company.uen}</span>
              </span>
              <input
                type="checkbox"
                checked={selectedIds.includes(company.id)}
                onChange={() => onToggle(company.id)}
              />
            </label>
          ))}
        </div>
      )}
    </Card>
  );
}

