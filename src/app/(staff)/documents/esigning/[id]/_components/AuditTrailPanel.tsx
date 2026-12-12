"use client";

import { useState } from "react";
import { Card, EmptyState, ListRow, MoreMenu, SelectInput } from "@/components/ui";
import type { PersonOption } from "../_lib/audit-people";

export interface AuditRow {
  title: string;
  subtitle: string;
  /** The full date and time, shown when the pointer rests on the row. */
  tooltip: string;
  /** The filter keys of the people this row is about. */
  people: string[];
  /** A repeated draft edit, shown only after "Show draft changes" in the card's "…". */
  draftChange: boolean;
}

// The audit trail card: one person's activity can be picked out, with a count. Draft edits are hidden until the card's "…" is
// used; the counts are of the rows that can be seen.
export function AuditTrailPanel({ rows, options }: { rows: AuditRow[]; options: PersonOption[] }) {
  const [showDrafts, setShowDrafts] = useState(false);
  const [person, setPerson] = useState("");
  const drafts = rows.filter((row) => row.draftChange).length;
  const visible = showDrafts ? rows : rows.filter((row) => !row.draftChange);
  const people = options
    .map((option) => ({ ...option, count: visible.filter((row) => row.people.includes(option.key)).length }))
    .filter((option) => option.count > 0);
  // A person whose only rows were hidden again is no longer on offer: show everyone rather than an empty list.
  const chosen = people.some((option) => option.key === person) ? person : "";
  const shown = chosen ? visible.filter((row) => row.people.includes(chosen)) : visible;
  return (
    <Card
      title="Audit trail"
      subtitle="Kept with the completion certificate"
      actions={
        drafts > 0 ? (
          <MoreMenu label="More actions for the audit trail">
            {(close) => (
              <button type="button" onClick={() => { setShowDrafts(!showDrafts); close(); }}>
                {showDrafts ? "Hide draft changes" : "Show draft changes (" + drafts + ")"}
              </button>
            )}
          </MoreMenu>
        ) : undefined
      }
    >
      {rows.length === 0 ? (
        <EmptyState title="No activity yet" />
      ) : (
        <>
          {people.length > 1 ? (
            <SelectInput
              aria-label="Show activity of"
              value={chosen}
              onChange={(event) => setPerson(event.target.value)}
              options={[
                { value: "", label: "Everyone" },
                ...people.map((option) => ({ value: option.key, label: option.label + " (" + option.count + ")" })),
              ]}
            />
          ) : null}
          <p className="foot-note" aria-live="polite">
            {chosen ? "Showing " + shown.length + " of " + visible.length : visible.length + (visible.length === 1 ? " entry" : " entries")}
          </p>
          <div className="list">
            {shown.map((row, index) => (
              <ListRow key={index} title={row.title} subtitle={<span title={row.tooltip}>{row.subtitle}</span>} />
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
