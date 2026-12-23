"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Pill } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { RECORD_CHANGE_MAX_LENGTH, recordChangeProblem } from "@/lib/templates/record-fields/record-change-problem";
import { recordChangeText } from "@/lib/templates/record-fields/record-change-text";
import { differsFromRecord } from "../_lib/differs-from-record";
import type { RecordRow } from "../_lib/record-rows";
import { FieldInput } from "./FieldInput";

export interface RecordFieldRowProps {
  row: RecordRow;
  companyName: string;
  /** Several companies are on the page, so the box says whose value it is. */
  several: boolean;
  /** Unique on the page. */
  name: string;
  /** The new text, or null while there is no change: the record's own value prints. */
  onChange: (text: string | null) => void;
}

// One record field: its name and the value as the documents print it, or that it is not on record. Change opens a box for these documents
// only; the record's own value stays in view under it. Opening the box changes nothing: only text that differs from the record's does. The
// focus goes along, to the box and back to Change.
export function RecordFieldRow({ row, companyName, several, name, onChange }: RecordFieldRowProps) {
  const { key, label, value, onRecord, note, type, changed, unused } = row;
  // What the box holds while that is no change.
  const [draft, setDraft] = useState<string | null>(null);
  const [focus, setFocus] = useState<"box" | "change" | null>(null);
  const place = useRef<HTMLDivElement>(null);
  const typed = row.typed ?? draft;
  useEffect(() => {
    if (!focus) return;
    place.current?.querySelector<HTMLElement>(focus === "box" ? "input:not([type=hidden]),textarea" : "button")?.focus();
    setFocus(null);
  }, [focus]);
  if (typed === null) {
    return (
      <div className="li rec-row" ref={place}>
        <span className="a">
          <b>{label}</b>
          {value === null ? null : <span className="rec-value">{value}</span>}
          {note ? <span>{note}</span> : null}
        </span>
        {value === null && !note ? <Pill tone="amber">Not on record</Pill> : null}
        {type ? (
          <Button
            size="sm"
            aria-label={"Change " + row.name + " for " + companyName}
            onClick={() => {
              setDraft(row.start);
              setFocus("box");
            }}
          >
            Change
          </Button>
        ) : null}
      </div>
    );
  }
  const spec: FieldSpec = { key, label: row.name + (several ? " (" + companyName + ")" : ""), type: type === null || type === "yearEnd" ? "text" : type, choices: [], source: "set" };
  const gap = row.own.length > 0 && row.own.every((one) => one === null) && onRecord !== null;
  const record = onRecord === null ? "The record has none." : "The record has: " + (value ?? onRecord) + (gap ? ". Word templates can't fill that in." : "");
  const blank = value !== null ? "Blank, so the record's value prints: " + value : row.leftOut ? "Still blank, so the text about it is left out." : "Still blank, so it will be a marked blank.";
  const foot =
    unused === "section"
      ? "These documents don't print it, but it decides which sections they have."
      : unused === "none"
        ? "These documents don't use it, so it changes nothing."
        : typed.trim() === "" ? blank : record;
  return (
    <div className="rec-change" ref={place}>
      <FieldInput
        spec={spec}
        name={name}
        value={typed}
        problem={recordChangeProblem(key, typed) ?? undefined}
        maxLength={RECORD_CHANGE_MAX_LENGTH}
        onChange={(text) => {
          setDraft(text);
          onChange(differsFromRecord(row, text) ? text : null);
        }}
      />
      {changed !== null && changed !== recordChangeText(key, typed).text ? <span className="foot-note rec-value">{"Prints as: " + changed}</span> : null}
      {key === "company.name" && changed !== null ? <span className="foot-note">The titles of the documents keep the name on record.</span> : null}
      <div className="rec-change-foot">
        <span className="foot-note rec-value">{foot}</span>
        {changed !== null ? <Pill tone="violet">Changed for these documents</Pill> : null}
        <Button
          size="sm"
          aria-label={"Use the record's " + row.name + " for " + companyName}
          onClick={(event) => {
            // A row that only the change kept goes away with it: the company's own line takes the focus.
            if (unused) event.currentTarget.closest("section,details")?.querySelector<HTMLElement>("h3,summary")?.focus();
            setDraft(null);
            setFocus("change");
            onChange(null);
          }}
        >
          Use the record&apos;s
        </Button>
      </div>
    </div>
  );
}
