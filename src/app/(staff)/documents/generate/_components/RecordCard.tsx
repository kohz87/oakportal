"use client";

import { Button, Card } from "@/components/ui";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import type { CompanyAsks } from "../_lib/batch-asks";
import { personBlanks } from "../_lib/person-blanks";
import type { RecordList } from "../_lib/record-lists";
import { recordRows } from "../_lib/record-rows";
import type { WizardCompany } from "../_lib/wizard-types";
import { RecordCompany } from "./RecordCompany";

export interface RecordCardProps {
  companies: readonly WizardCompany[];
  details: ConfigureDetails;
  answers: CompanyAnswers;
  /** The changes among them as they are sent. */
  changes: CompanyAnswers;
  lists: readonly RecordList[];
  asksOf: (companyId: string) => CompanyAsks;
  loading: boolean;
  /** Why the records could not be read. */
  error: string | null;
  onChange: (companyId: string, key: string, text: string | null) => void;
  onUseList: (companyId: string, tag: string) => void;
  onReadAgain: () => void;
}

// What the documents take from each company's record, first on Configure: every value as it will print, what is not on record, and a change
// for these documents only. Nothing shows when no document takes anything from a record.
export function RecordCard({ companies, details, answers, changes, lists, asksOf, loading, error, onChange, onUseList, onReadAgain }: RecordCardProps) {
  const shown = companies.map((company) => {
    const own = Object.hasOwn(details, company.id) ? details[company.id] : undefined;
    const waiting = own ? null : loading ? "Reading the record…" : error ? "The record could not be read." : null;
    return { company, waiting, rows: recordRows(own?.record ?? [], answers[company.id], { read: own !== undefined && !loading, sent: changes[company.id] }), lists: lists.filter((list) => list.companyId === company.id), personBlanks: own ? personBlanks(own.people, asksOf(company.id)) : [] };
  });
  const empty = shown.every((one) => !one.waiting && one.rows.length + one.lists.length + one.personBlanks.length === 0);
  if (empty && !error) return null;
  return (
    <Card
      id="company-record"
      title="From the company record"
      subtitle="As the documents will print it. A change here is for these documents only; the record stays as it is."
      actions={
        <Button size="sm" disabled={loading} onClick={onReadAgain}>
          {loading ? "Reading…" : "Read again"}
        </Button>
      }
    >
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="list">
        {shown.map((one) => (
          <RecordCompany key={one.company.id} {...one} only={companies.length === 1} onChange={(key, text) => onChange(one.company.id, key, text)} onUseList={(tag) => onUseList(one.company.id, tag)} />
        ))}
      </div>
    </Card>
  );
}
