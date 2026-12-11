"use client";

import type { ReactNode } from "react";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { Button, EmptyState } from "@/components/ui";
import type { PickerDocument } from "../_lib/picker-types";

const PAGE = 8;

export interface PickerDocumentListProps {
  rows: PickerDocument[];
  addedSourceIds: ReadonlySet<string>;
  busy: boolean;
  /** Show every row; otherwise the first page only (the "…" menu above the list switches it). */
  all: boolean;
  emptyText: string;
  emptyHint?: string;
  emptyAction?: ReactNode;
  onPick: (row: PickerDocument) => void;
}

// Documents that can be added to the envelope, each with an Add or Added button.
export function PickerDocumentList({ rows, addedSourceIds, busy, all, emptyText, emptyHint, emptyAction, onPick }: PickerDocumentListProps) {
  if (rows.length === 0) return <EmptyState title={emptyText} description={emptyHint} action={emptyAction} />;
  return (
    <div className="list">
      {(all ? rows : rows.slice(0, PAGE)).map((row) => (
        <div key={row.id} className={row.blockedReason ? "li esg-blocked" : "li"}>
          <span className="a">
            <b>{row.name}</b>
            <span>{(row.companyName ? shortCompanyName(row.companyName) + " · " : "") + row.detail}</span>
            {row.blockedReason ? <span>{row.blockedReason}</span> : null}
          </span>
          {row.blockedReason ? (
            <Button size="sm" icon="plus" disabled>
              Add
            </Button>
          ) : addedSourceIds.has(row.id) ? (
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
