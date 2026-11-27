"use client";

import { useState } from "react";
import { MoreMenu, SearchBox } from "@/components/ui";
import type { PickerDocument } from "../_lib/picker-types";
import { PickerDocumentList } from "./PickerDocumentList";
import { SourceSeg } from "./SourceSeg";
import { UploadDropZone } from "./UploadDropZone";

// The mockup's list is short and plain. A long list gets a "…" with Search documents and Show all; nothing else shows.
const LONG_FROM = 8;

export type SourceChoice = "vault" | "generated" | "upload";

export interface DocumentSourcePanelProps {
  vaultRows: PickerDocument[];
  generatedRows: PickerDocument[];
  addedSourceIds: ReadonlySet<string>;
  busy: boolean;
  onPick: (row: PickerDocument, source: "VAULT" | "GENERATED") => void;
  onUpload: (file: File) => void;
}

// Where documents come from: the vault, generated documents, an upload, and a disabled SharePoint option.
export function DocumentSourcePanel(props: DocumentSourcePanelProps) {
  const [source, setSource] = useState<SourceChoice>("vault");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [all, setAll] = useState(false);
  const sourceRows = source === "vault" ? props.vaultRows : props.generatedRows;
  const needle = query.trim().toLowerCase();
  const matches = (rows: PickerDocument[]) => rows.filter((row) => !needle || row.name.toLowerCase().includes(needle));
  return (
    <>
      <div className="tools esg-wrap">
        <SourceSeg value={source} onChange={setSource} />
        {source !== "upload" && sourceRows.length > LONG_FROM ? (
          <MoreMenu label="More actions for the document list">
            {(close) => (
              <>
                <button type="button" onClick={() => { setSearching(!searching); setQuery(""); close(); }}>
                  {searching ? "Hide search" : "Search documents"}
                </button>
                <button type="button" onClick={() => { setAll(!all); close(); }}>
                  {all ? "Show the first " + LONG_FROM : "Show all " + sourceRows.length}
                </button>
              </>
            )}
          </MoreMenu>
        ) : null}
      </div>
      {source === "upload" ? (
        <UploadDropZone busy={props.busy} onUpload={props.onUpload} />
      ) : (
        <>
          {searching && sourceRows.length > LONG_FROM ? (
            <SearchBox placeholder="Search documents" value={query} onChange={(event) => setQuery(event.target.value)} />
          ) : null}
          <PickerDocumentList
            rows={matches(sourceRows)}
            addedSourceIds={props.addedSourceIds}
            busy={props.busy}
            all={all}
            emptyText={source === "vault" ? "Nothing in this vault yet" : "No generated documents yet"}
            onPick={(row) => props.onPick(row, source === "vault" ? "VAULT" : "GENERATED")}
          />
        </>
      )}
    </>
  );
}
