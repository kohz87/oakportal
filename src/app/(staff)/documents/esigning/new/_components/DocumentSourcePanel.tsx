"use client";

import { useState } from "react";
import { Button, describeEmpty, MoreMenu, SearchField } from "@/components/ui";
import type { PickerDocument } from "../_lib/picker-types";
import { PickerDocumentList } from "./PickerDocumentList";
import { sharePointPickerKey } from "./share-point-picker-key";
import { SharePointPicker } from "./SharePointPicker";
import { SourceSeg } from "./SourceSeg";
import { UploadDropZone } from "./UploadDropZone";

// The mockup's list is short and plain. Search is always beside a list with documents; a long list also gets a "…" with Show all; a search shows every match.
const LONG_FROM = 8;

export type SourceChoice = "vault" | "generated" | "sharepoint" | "upload";

export interface DocumentSourcePanelProps {
  vaultRows: PickerDocument[];
  generatedRows: PickerDocument[];
  addedSourceIds: ReadonlySet<string>;
  busy: boolean;
  onPick: (row: PickerDocument, source: "VAULT" | "GENERATED") => void;
  onUpload: (files: File[]) => void;
  /** The envelope's company, which decides the SharePoint folder to browse; null browses Clients. */
  envelopeId: string | null;
  companyId: string | null;
  /** The person may link a SharePoint folder to the company from the SharePoint tab. */
  canLinkFolder: boolean;
  onAddSharePoint: (items: { id: string; name: string }[]) => void;
  /** SharePoint is switched on; when off its tab is disabled. */
  sharePointOn: boolean;
}

// Where documents come from: the vault, generated documents, SharePoint, or an upload.
export function DocumentSourcePanel(props: DocumentSourcePanelProps) {
  const [source, setSource] = useState<SourceChoice>("vault");
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const sourceRows = source === "vault" ? props.vaultRows : props.generatedRows;
  const listed = source === "vault" || source === "generated";
  const needle = query.trim().toLowerCase();
  const matches = (rows: PickerDocument[]) => rows.filter((row) => !needle || row.name.toLowerCase().includes(needle));
  // With a company chosen the list is that company's only, so an empty one says nothing about the whole vault.
  const firstRunTitle = props.companyId
    ? "No " + (source === "vault" ? "vault" : "generated") + " documents for this company yet"
    : source === "vault" ? "Nothing in this vault yet" : "No generated documents yet";
  const empty = describeEmpty({
    noun: source === "vault" ? "vault documents" : "generated documents",
    search: query,
    firstRun: { title: firstRunTitle, hint: "" },
  });
  return (
    <>
      <div className="tools esg-wrap">
        <SourceSeg value={source} onChange={setSource} sharePointOn={props.sharePointOn} />
        {listed && !needle && sourceRows.length > LONG_FROM ? (
          <MoreMenu label="More actions for the document list">
            {(close) => (
              <>
                <button type="button" onClick={() => { setAll(!all); close(); }}>
                  {all ? "Show the first " + LONG_FROM : "Show all " + sourceRows.length}
                </button>
              </>
            )}
          </MoreMenu>
        ) : null}
      </div>
      <div role="tabpanel" id="doc-source-panel" aria-labelledby={"doc-source-tab-" + source}>
        {source === "upload" ? (
          <UploadDropZone busy={props.busy} onUpload={props.onUpload} />
        ) : source === "sharepoint" ? (
          <SharePointPicker key={sharePointPickerKey(props.companyId)} envelopeId={props.envelopeId} companyId={props.companyId} busy={props.busy} canLinkFolder={props.canLinkFolder} onAdd={props.onAddSharePoint} />
        ) : (
          <>
            {sourceRows.length > 0 || query ? <SearchField placeholder="Search documents" value={query} onChange={setQuery} /> : null}
            <PickerDocumentList
              source={source === "vault" ? "VAULT" : "GENERATED"}
              rows={matches(sourceRows)}
              addedSourceIds={props.addedSourceIds}
              busy={props.busy}
              // A search shows every match.
              all={all || needle !== ""}
              emptyText={empty.title}
              emptyHint={empty.hint || undefined}
              emptyAction={empty.filtered ? <Button size="sm" className="empty-clear" onClick={() => setQuery("")}>{empty.clearLabel}</Button> : undefined}
              onPick={(row) => props.onPick(row, source === "vault" ? "VAULT" : "GENERATED")}
            />
          </>
        )}
      </div>
    </>
  );
}
