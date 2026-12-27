"use client";

import { Card } from "@/components/ui/Card";
import { companyLimit } from "../_lib/company-limit";
import { useCompanySummaries } from "../_lib/use-company-summaries";
import type { WizardCompany } from "../_lib/wizard-types";
import { CompanySummaryFacts } from "./CompanySummaryFacts";

// The picked companies' main details, read from their records, so it is seen at once that they come along. One company is open; several are
// a folded line each. Nothing shows before one is picked. While they are read, each has its line already, so nothing below moves.
export function CompanySummaryCard({ companies }: { companies: readonly WizardCompany[] }) {
  // No batch holds more, and the server refuses to read more at once.
  const { values, loading, error } = useCompanySummaries(companies.slice(0, companyLimit(1)).map(({ id }) => id));
  if (companies.length === 0) return null;
  return (
    <Card id="company-summary" title="From the company record" subtitle="Filled in for you when the documents are made">
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="list">
        {companies.map(({ id, name }) => {
          const summary = Object.hasOwn(values, id) ? values[id] : undefined;
          const facts = summary || (loading && !error) ? <CompanySummaryFacts summary={summary ?? null} /> : <p className="sub">No details to show.</p>;
          return companies.length === 1 ? (
            <section key={id} className="stack" aria-label={name}>
              <h3 className="people-heading">{name}</h3>
              {facts}
            </section>
          ) : (
            <details key={id} className="stack">
              <summary className="ver-sum">{name}</summary>
              {facts}
            </details>
          );
        })}
      </div>
    </Card>
  );
}
