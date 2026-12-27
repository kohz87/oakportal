"use client";

import { useState, type ReactNode } from "react";
import { Button, Card, describeEmpty, EmptyState, SearchField } from "@/components/ui";
import { Pager } from "@/components/ui/Pager";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { companyLimit } from "../_lib/company-limit";
import { filterCompanies } from "../_lib/filter-companies";
import type { WizardCompany } from "../_lib/wizard-types";
import { CompanySummaryCard } from "./CompanySummaryCard";
import { PickRow } from "./PickRow";
import { SelectedCard } from "./SelectedCard";

const PAGE_SIZE = 20;

export interface WizardCompanyStepProps {
  companies: WizardCompany[];
  selectedIds: string[];
  query: string;
  /** How many templates are chosen: it sets how many companies one batch may hold. */
  templateCount: number;
  onToggle: (id: string) => void;
  onQuery: (query: string) => void;
  /** Whether the documents can be made for the chosen companies (CompanyChecks). */
  checks?: ReactNode;
}

// Step 2: pick one or more companies, 20 to a page. Every chosen template is drafted for each chosen company. The chosen ones stand beside the list, whatever page or search is
// showing, with what keeps a document from being made and what their records fill in.
export function WizardCompanyStep({ companies, selectedIds, query, templateCount, onToggle, onQuery, checks = null }: WizardCompanyStepProps) {
  const [page, setPage] = useState(1);
  const limit = companyLimit(templateCount);
  const full = selectedIds.length >= limit;
  const visible = filterCompanies(companies, query);
  const current = Math.min(page, Math.max(1, Math.ceil(visible.length / PAGE_SIZE)));
  const empty = describeEmpty({ noun: "companies", search: query, firstRun: { title: "No companies yet", hint: "Add a company first." } });
  const chosen = selectedIds.flatMap((id) => companies.filter((company) => company.id === id));
  const search = (next: string) => {
    setPage(1);
    onQuery(next);
  };
  return (
    <div className="pick-step">
      <Card title="Companies" subtitle={"Up to " + limit + " at a time"}>
        <div className="tools">
          <SearchField placeholder="Search by name or UEN" value={query} onChange={search} />
        </div>
        {selectedIds.length > limit ? (
          <p className="form-error" role="alert">
            Remove {selectedIds.length - limit}: a batch with this many templates holds up to {limit} companies.
          </p>
        ) : full ? (
          <p className="sub" role="status">
            You have the most companies one batch can hold. Remove one to choose another.
          </p>
        ) : null}
        {visible.length === 0 ? (
          <EmptyState
            title={empty.title}
            description={empty.hint}
            action={
              empty.filtered ? (
                <Button size="sm" onClick={() => search("")}>
                  {empty.clearLabel}
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="list">
            {paginateRows(visible, current, PAGE_SIZE).map(({ id, name, uen }) => {
              const picked = selectedIds.includes(id);
              return <PickRow key={id} name={name} kind={"UEN " + uen} picked={picked} disabled={!picked && full} onToggle={() => onToggle(id)} />;
            })}
          </div>
        )}
        <Pager page={current} pageSize={PAGE_SIZE} total={visible.length} baseHref="" noun={["company", "companies"]} label="Company pages" onPage={setPage} />
      </Card>
      <div className="gen-main">
        <SelectedCard noun={["company", "companies"]} items={chosen} empty="Nothing yet. Add a company from the list." onRemove={onToggle} />
        {checks}
        <CompanySummaryCard companies={chosen} />
      </div>
    </div>
  );
}
