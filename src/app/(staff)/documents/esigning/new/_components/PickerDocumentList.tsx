"use client";

import { Button, EmptyState } from "@/components/ui";
import type { PickerDocument } from "../_lib/picker-types";

export interface PickerDocumentListProps {
  rows: PickerDocument[];
  addedSourceIds: ReadonlySet<string>;
  busy: boolean;
  emptyText: string;
  onPick: (row: PickerDocument) => void;
}

// Documents that can be added to the envelope, each with an Add or Added button.
export function PickerDocumentList({ rows, addedSourceIds, busy, emptyText, onPick }: PickerDocumentListProps) {
  if (rows.length === 0) return <EmptyState title={emptyText} />;
  return (
    <div className="list">
      {rows.map((row) => (
        <div key={row.id} className="li">
          <span className="a">
            <b>{row.name}</b>
            <span>{(row.companyName ? row.companyName + " · " : "") + row.detail}</span>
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
    </div>
  );
}
