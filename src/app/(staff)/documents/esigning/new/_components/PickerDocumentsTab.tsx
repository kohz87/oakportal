"use client";

import { useEffect } from "react";
import { Button, describeEmpty, Pager, SearchField } from "@/components/ui";
import type { PickerDocument } from "../_lib/picker-types";
import { PickerDocumentList } from "./PickerDocumentList";
import { usePickerDocuments } from "./use-picker-documents";

export interface PickerDocumentsTabProps {
  source: "VAULT" | "GENERATED";
  /** The envelope's company; the list is that company's documents only. Null lists every document. */
  companyId: string | null;
  query: string;
  onQuery: (value: string) => void;
  addedSourceIds: ReadonlySet<string>;
  busy: boolean;
  onPick: (row: PickerDocument) => void;
  /** Called once the list is known (loaded or failed), so the tab panel can stop holding its height. */
  onSettled?: () => void;
}

// One page of the vault or generated documents, with the search box above it and the pager below. A search or a change of company starts at page 1.
export function PickerDocumentsTab({ source, companyId, query, onQuery, addedSourceIds, busy, onPick, onSettled }: PickerDocumentsTabProps) {
  const docs = usePickerDocuments(source, companyId, query);
  const loading = docs.status === "loading";
  useEffect(() => {
    if (!loading) onSettled?.();
  }, [loading, onSettled]);
  const listed = source === "VAULT" ? "vault documents" : "generated documents";
  // With a company chosen the list is that company's only, so an empty one says nothing about the whole vault.
  const firstRunTitle = companyId ? "No " + listed + " for this company yet" : source === "VAULT" ? "Nothing in this vault yet" : "No generated documents yet";
  const empty = describeEmpty({ noun: listed, search: query, firstRun: { title: firstRunTitle, hint: "" } });
  // Only once the whole list is known to be empty: the box must not vanish while a cleared search is still loading.
  const nothingToSearch = docs.status === "done" && !query && !docs.answeredQuery && docs.total === 0;
  const showList = docs.rows.length > 0 || docs.status === "done";
  return (
    <div className="stack">
      {nothingToSearch ? null : <SearchField placeholder="Search documents" value={query} onChange={onQuery} />}
      {docs.status === "failed" ? (
        <div className="tools">
          <p className="form-error" role="alert">
            {docs.problem}
          </p>
          <Button size="sm" onClick={docs.retry}>
            Try again
          </Button>
        </div>
      ) : null}
      {docs.status === "loading" && docs.rows.length === 0 ? (
        <p className="foot-note" role="status">
          Loading documents…
        </p>
      ) : null}
      {showList ? (
        <div className={docs.status === "loading" ? "pk-busy" : undefined} aria-busy={docs.status === "loading"}>
          <PickerDocumentList
            source={source}
            rows={docs.rows}
            addedSourceIds={addedSourceIds}
            busy={busy}
            emptyText={empty.title}
            emptyHint={empty.hint || undefined}
            emptyAction={
              empty.filtered ? (
                <Button size="sm" className="empty-clear" onClick={() => onQuery("")}>
                  {empty.clearLabel}
                </Button>
              ) : undefined
            }
            onPick={onPick}
          />
        </div>
      ) : null}
      <Pager page={docs.page} pageSize={docs.pageSize} total={docs.total} baseHref="" noun={["document", "documents"]} label="Document pages" onPage={docs.setPage} />
    </div>
  );
}
