"use client";

import { useState } from "react";
import { Button, describeEmpty, MoreMenu, SearchField } from "@/components/ui";
import type { PickerDocument } from "../_lib/picker-types";
import { PickerDocumentList } from "./PickerDocumentList";
import { sharePointPickerKey } from "./share-point-picker-key";
import { SharePointPicker } from "./SharePointPicker";
import { SourceSeg } from "./SourceSeg";
import { UploadDropZone } from "./UploadDropZone";

// The mockup's list is short and plain. A long list gets a "…" with Search documents and Show all; nothing else shows.
const LONG_FROM = 8;

export type SourceChoice = "vault" | "generated" | "sharepoint" | "upload";

export interface DocumentSourcePanelProps {
  vaultRows: PickerDocument[];
  generatedRows: PickerDocument[];
  addedSourceIds: ReadonlySet<string>;
  busy: boolean;
  onPick: (row: PickerDocument, source: "VAULT" | "GENERATED") => void;
  onUpload: (file: File) => void;
  /** The envelope's company, which decides the SharePoint folder to browse; null browses Clients. */
  envelopeId: string | null;
  companyId: string | null;
  onAddSharePoint: (items: { id: string; name: string }[]) => void;
  /** SharePoint is switched on; when off its tab is disabled. */
  sharePointOn: boolean;
}

// Where documents come from: the vault, generated documents, SharePoint, or an upload.
export function DocumentSourcePanel(props: DocumentSourcePanelProps) {
  const [source, setSource] = useState<SourceChoice>("vault");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [all, setAll] = useState(false);
  const sourceRows = source === "vault" ? props.vaultRows : props.generatedRows;
  const listed = source === "vault" || source === "generated";
  const needle = query.trim().toLowerCase();
  const matches = (rows: PickerDocument[]) => rows.filter((row) => !needle || row.name.toLowerCase().includes(needle));
  const empty = describeEmpty({
    noun: source === "vault" ? "vault documents" : "generated documents",
    search: query,
    firstRun: { title: source === "vault" ? "Nothing in this vault yet" : "No generated documents yet", hint: "" },
  });
  return (
    <>
      <div className="tools esg-wrap">
        <SourceSeg value={source} onChange={setSource} sharePointOn={props.sharePointOn} />
        {listed && sourceRows.length > LONG_FROM ? (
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
      ) : source === "sharepoint" ? (
        <SharePointPicker key={sharePointPickerKey(props.companyId)} envelopeId={props.envelopeId} companyId={props.companyId} busy={props.busy} onAdd={props.onAddSharePoint} />
      ) : (
        <>
          {searching && sourceRows.length > LONG_FROM ? (
            <SearchField placeholder="Search documents" value={query} onChange={setQuery} />
          ) : null}
          <PickerDocumentList
            rows={matches(sourceRows)}
            addedSourceIds={props.addedSourceIds}
            busy={props.busy}
            all={all}
            emptyText={empty.title}
            emptyHint={empty.hint || undefined}
            emptyAction={empty.filtered ? <Button size="sm" className="empty-clear" onClick={() => setQuery("")}>{empty.clearLabel}</Button> : undefined}
            onPick={(row) => props.onPick(row, source === "vault" ? "VAULT" : "GENERATED")}
          />
        </>
      )}
    </>
  );
}
