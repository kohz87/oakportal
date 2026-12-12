"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { Button, EmptyState } from "@/components/ui";
import type { PickerDocument } from "../_lib/picker-types";
import { PreviewLink } from "./PreviewLink";

const PAGE = 8;

export interface PickerDocumentListProps {
  /** Where the rows come from, which decides where a preview opens and what a blocked row links to. */
  source: "VAULT" | "GENERATED";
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

// Documents that can be added to the envelope, each with a preview and an Add or Added button. A blocked one says why and links to it.
export function PickerDocumentList({ source, rows, addedSourceIds, busy, all, emptyText, emptyHint, emptyAction, onPick }: PickerDocumentListProps) {
  if (rows.length === 0) return <EmptyState title={emptyText} description={emptyHint} action={emptyAction} />;
  return (
    <div className="list">
      {(all ? rows : rows.slice(0, PAGE)).map((row) => (
        <div key={row.id} className="li esg-wrap-row">
          <span className="a">
            <b className={row.blockedReason ? "esg-blocked" : undefined}>{row.name}</b>
            <span>{(row.companyName ? shortCompanyName(row.companyName) + " · " : "") + row.detail}</span>
            {row.blockedReason ? (
              <span>
                {row.blockedReason + " "}
                {source === "GENERATED" ? (
                  <Link href={"/documents/generated/" + row.id}>
                    Open the document
                  </Link>
                ) : null}
              </span>
            ) : null}
          </span>
          <span className="esg-row-acts">
            <PreviewLink href={(source === "VAULT" ? "/documents/vault/" : "/documents/generated/") + row.id + "/file"} name={row.name} />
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
          </span>
        </div>
      ))}
    </div>
  );
}
