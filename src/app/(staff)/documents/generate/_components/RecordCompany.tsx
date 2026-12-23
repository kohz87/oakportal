"use client";

import Link from "next/link";
import { Button, Pill } from "@/components/ui";
import type { RecordList } from "../_lib/record-lists";
import type { RecordRow } from "../_lib/record-rows";
import type { WizardCompany } from "../_lib/wizard-types";
import { RecordFieldRow } from "./RecordFieldRow";

export interface RecordCompanyProps {
  company: WizardCompany;
  rows: readonly RecordRow[];
  lists: readonly RecordList[];
  /** Details that the people picked for this company lack. */
  personBlanks: readonly string[];
  /** Why there is nothing to show yet; null once the record has been read. */
  waiting: string | null;
  /** The only company of the batch is open; several are a folded line each. */
  only: boolean;
  onChange: (key: string, text: string | null) => void;
  onUseList: (tag: string) => void;
}

// One company of the record card: its fields, the people its lists name, and what is not on record. The folded line counts what needs a look.
export function RecordCompany({ company, rows, lists, personBlanks, waiting, only, onChange, onUseList }: RecordCompanyProps) {
  const blanks = rows.filter((row) => row.value === null && !row.note && row.changed === null).length + personBlanks.length;
  const changes = rows.filter((row) => row.changed !== null).length + lists.filter((list) => list.changed).length;
  const counts = [blanks > 0 ? blanks + " not on record" : "", changes > 0 ? changes + " changed" : ""].filter(Boolean).join(" · ");
  const body = (
    <>
      <div className="list">
        {waiting ? <p className="sub">{waiting}</p> : null}
        {rows.map((row) => (
          <RecordFieldRow key={row.id} row={row} companyName={company.name} several={!only} name={"record-" + company.id + "-" + row.id} onChange={(text) => onChange(row.key, text)} />
        ))}
        {lists.map((list) => (
          <div key={list.tag} className="li rec-row">
            <span className="a">
              <b>{list.label}</b>
              <span className="rec-value">{list.names.join(", ") || "Nobody picked"}</span>
            </span>
            {list.changed ? <Pill tone="violet">Changed for these documents</Pill> : null}
            {list.changed ? (
              <Button size="sm" aria-label={"Use the record's " + list.label + " for " + company.name} onClick={(event) => {
                // The button goes away with the change.
                event.currentTarget.closest(".li")?.querySelector<HTMLElement>("a")?.focus();
                onUseList(list.tag);
              }}>
                Use the record&apos;s
              </Button>
            ) : null}
            <a className="btn sm" href="#people" aria-label={"Pick people for " + list.label + ", " + company.name}>
              Pick people
            </a>
          </div>
        ))}
        {personBlanks.map((label) => (
          <div key={label} className="li">
            <span className="a">
              <b>{label}</b>
            </span>
            <Pill tone="amber">Not on record</Pill>
          </div>
        ))}
      </div>
      <p className="foot-note">
        <Link href={"/companies/" + company.id} target="_blank" rel="noopener">
          Open {company.name}
        </Link>{" "}
        (opens in a new tab){blanks > 0 ? " to add what is not on record. Left as they are, these will be marked blanks." : ""}
      </p>
    </>
  );
  if (only) {
    return (
      <section className="stack" aria-label={company.name}>
        <h3 className="people-heading" tabIndex={-1}>{company.name}</h3>
        {body}
      </section>
    );
  }
  return (
    <details className="stack">
      <summary className="ver-sum">
        {company.name}
        {counts ? <span className="sub">{counts}</span> : null}
      </summary>
      {body}
    </details>
  );
}
