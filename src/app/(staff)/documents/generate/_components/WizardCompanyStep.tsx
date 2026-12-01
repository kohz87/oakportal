"use client";

import { Button, Card, describeEmpty, EmptyState, SearchField } from "@/components/ui";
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
  const empty = describeEmpty({ noun: "companies", search: query, firstRun: { title: "No companies yet", hint: "Add a company first." } });
  return (
    <Card title="Companies" subtitle={selectedIds.length + " selected"}>
      <div className="tools">
        <SearchField placeholder="Search companies" value={query} onChange={onQuery} />
      </div>
      {visible.length === 0 ? (
        <EmptyState
          title={empty.title}
          description={empty.hint}
          action={
            empty.filtered ? (
              <Button size="sm" onClick={() => onQuery("")}>
                {empty.clearLabel}
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="list">
          {visible.map((company) => (
            <label key={company.id} className="li wiz-pick">
              <input
                type="checkbox"
                checked={selectedIds.includes(company.id)}
                onChange={() => onToggle(company.id)}
                aria-label={"Choose " + company.name}
              />
              <span className="a">
                <b>{company.name}</b>
                <span>UEN {company.uen}</span>
              </span>
            </label>
          ))}
        </div>
      )}
    </Card>
  );
}

