import { Card } from "@/components/ui";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import type { RecordList } from "../_lib/record-lists";
import { recordRows } from "../_lib/record-rows";
import type { WizardCompany } from "../_lib/wizard-types";

export interface ReviewRecordCardProps {
  companies: readonly WizardCompany[];
  details: ConfigureDetails;
  /** The changes as they are sent. */
  changes: CompanyAnswers;
  /** The records are still being read. */
  loading: boolean;
  lists: readonly RecordList[];
}

// What stands in for the company record in these documents, before they are made. A change that only decides a section says so: nothing prints
// it. Nothing shows when nothing was changed.
export function ReviewRecordCard({ companies, details, changes, loading, lists }: ReviewRecordCardProps) {
  const changed = companies.flatMap((company) => {
    const own = Object.hasOwn(details, company.id) ? details[company.id] : undefined;
    const sent = changes[company.id] ?? {};
    // A change shows even while the record is still being read.
    const rows = recordRows(own?.record ?? [], sent, { read: own !== undefined && !loading, sent }).filter((row) => row.changed !== null || row.unused === "section");
    const people = lists.filter((list) => list.companyId === company.id && list.changed);
    return rows.length + people.length > 0 ? [{ company, rows, people }] : [];
  });
  if (changed.length === 0) return null;
  return (
    <Card title="Changed for these documents" subtitle="Used instead of the company record. The record stays as it is.">
      {changed.map(({ company, rows, people }) => (
        <section key={company.id} className="people-block" aria-label={"Changed for " + company.name}>
          <h3 className="people-heading">{company.name}</h3>
          <div className="list">
            {rows.map((row) => (
              <div key={row.id} className="li">
                <span className="a">
                  <b>{row.label}</b>
                  <span className="rec-value">{row.changed ?? row.typed}</span>
                  {row.unused ? <span>Not printed: it only decides which sections there are</span> : null}
                  {row.value === null ? null : <span className="rec-value">{"The record has: " + row.value}</span>}
                </span>
              </div>
            ))}
            {people.map((list) => (
              <div key={list.tag} className="li">
                <span className="a">
                  <b>{list.label}</b>
                  <span className="rec-value">{list.names.join(", ") || "Nobody picked"}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </Card>
  );
}
