"use client";

import { Fragment, useState } from "react";
import { Button, Card, describeEmpty, EmptyState, SearchField } from "@/components/ui";
import { Pager } from "@/components/ui/Pager";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { companyLimit } from "../_lib/company-limit";
import { filterCompanies } from "../_lib/filter-companies";
import type { WizardCompany } from "../_lib/wizard-types";
import { SelectedCompanyChips } from "./SelectedCompanyChips";

const PAGE_SIZE = 20;

export interface WizardCompanyStepProps {
  companies: WizardCompany[];
  selectedIds: string[];
  query: string;
  /** How many templates are chosen: it sets how many companies one batch may hold. */
  templateCount: number;
  onToggle: (id: string) => void;
  onQuery: (query: string) => void;
}

// Step 1, beside the templates: pick one or more companies, 20 to a page. Every chosen template is drafted for each chosen company. The chosen ones stay in
// view as chips and under "Selected", whatever page or search is showing. On a phone each has a link to what its record fills in.
export function WizardCompanyStep({ companies, selectedIds, query, templateCount, onToggle, onQuery }: WizardCompanyStepProps) {
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"all" | "selected">("all");
  const limit = companyLimit(templateCount);
  const full = selectedIds.length >= limit;
  const visible = filterCompanies(companies, query, selectedIds, view === "selected");
  const current = Math.min(page, Math.max(1, Math.ceil(visible.length / PAGE_SIZE)));
  const empty = describeEmpty({ noun: "companies", search: query, firstRun: { title: "No companies yet", hint: "Add a company first." } });
  const nothingSelected = view === "selected" && selectedIds.length === 0;
  const search = (next: string) => {
    setPage(1);
    onQuery(next);
  };
  return (
    <Card title="Companies" subtitle={selectedIds.length + " selected · up to " + limit}>
      <div className="tools">
        <SearchField placeholder="Search by name or UEN" value={query} onChange={search} />
        <SegmentedControl
          label="Companies to show"
          compact
          value={view}
          onChange={(value) => {
            setPage(1);
            setView(value === "selected" ? "selected" : "all");
          }}
          items={[
            { value: "all", label: "All" },
            { value: "selected", label: "Selected (" + selectedIds.length + ")" },
          ]}
        />
      </div>
      <SelectedCompanyChips companies={companies.filter((company) => selectedIds.includes(company.id))} onRemove={onToggle} />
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
          title={nothingSelected ? "No companies selected" : empty.title}
          description={nothingSelected ? "Tick a company under All." : empty.hint}
          action={
            !nothingSelected && empty.filtered ? (
              <Button size="sm" onClick={() => search("")}>
                {empty.clearLabel}
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="list">
          {paginateRows(visible, current, PAGE_SIZE).map((company) => {
            const chosen = selectedIds.includes(company.id);
            return (
              <Fragment key={company.id}>
                <label className={chosen ? "li wiz-pick on" : "li wiz-pick"}>
                  <input type="checkbox" checked={chosen} disabled={!chosen && full} onChange={() => onToggle(company.id)} aria-label={"Choose " + company.name} />
                  <span className="a">
                    <b>{company.name}</b>
                    <span>UEN {company.uen}</span>
                  </span>
                </label>
                {/* On a phone the picked companies' details stand below the whole list. */}
                {chosen ? (
                  <a className="wiz-pick-more" href="#company-summary" aria-label={"See what the record of " + company.name + " fills in"}>
                    See what its record fills in
                  </a>
                ) : null}
              </Fragment>
            );
          })}
        </div>
      )}
      <Pager page={current} pageSize={PAGE_SIZE} total={visible.length} baseHref="" noun={["company", "companies"]} label="Company pages" onPage={setPage} />
    </Card>
  );
}
