"use client";

import { shortCompanyName } from "@/lib/labels/short-company-name";
import { useState } from "react";
import { Button, EmptyState } from "@/components/ui";
import type { PickerDocument } from "../_lib/picker-types";

const PAGE = 8;

export interface PickerDocumentListProps {
  rows: PickerDocument[];
  addedSourceIds: ReadonlySet<string>;
  busy: boolean;
  emptyText: string;
  onPick: (row: PickerDocument) => void;
}

// Documents that can be added to the envelope, each with an Add or Added button.
export function PickerDocumentList({ rows, addedSourceIds, busy, emptyText, onPick }: PickerDocumentListProps) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return <EmptyState title={emptyText} />;
  return (
    <div className="list">
      {(all ? rows : rows.slice(0, PAGE)).map((row) => (
        <div key={row.id} className="li">
          <span className="a">
            <b>{row.name}</b>
            <span>{(row.companyName ? shortCompanyName(row.companyName) + " · " : "") + row.detail}</span>
          </span>
          {addedSourceIds.has(row.id) ? (
            <Button size="sm" icon="check" disabled>
              Added
            </Button>
          ) : (
            <Button size="sm" icon="plus" disabled={busy} onClick={() => onPick(row)}>
              Add
            </Button>
          )}
        </div>
      ))}
      {rows.length > PAGE && !all ? (
        <div className="acts">
          <Button size="sm" onClick={() => setAll(true)}>
            Show all {rows.length}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
