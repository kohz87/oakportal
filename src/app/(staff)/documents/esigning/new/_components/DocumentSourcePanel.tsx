"use client";

import { useState } from "react";
import { SearchBox, SegmentedControl } from "@/components/ui";
import type { PickerDocument } from "../_lib/picker-types";
import { PickerDocumentList } from "./PickerDocumentList";
import { UploadDropZone } from "./UploadDropZone";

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
  const needle = query.trim().toLowerCase();
  const matches = (rows: PickerDocument[]) => rows.filter((row) => !needle || row.name.toLowerCase().includes(needle));
  return (
    <>
      <div className="tools esg-wrap">
        <SegmentedControl
          label="Document source"
          value={source}
          onChange={(value) => setSource(value as SourceChoice)}
          items={[
            { value: "vault", label: "Document vault" },
            { value: "generated", label: "Generated" },
            { value: "upload", label: "Upload" },
          ]}
        />
        <span className="acts">
          <button type="button" className="btn sm" disabled>
            SharePoint
          </button>
          <span className="foot-note">SharePoint connects in Setup › Connectors (Phase 5)</span>
        </span>
      </div>
      {source === "upload" ? (
        <UploadDropZone busy={props.busy} onUpload={props.onUpload} />
      ) : (
        <>
          <SearchBox placeholder="Search documents" value={query} onChange={(event) => setQuery(event.target.value)} />
          <PickerDocumentList
            rows={matches(source === "vault" ? props.vaultRows : props.generatedRows)}
            addedSourceIds={props.addedSourceIds}
            busy={props.busy}
            emptyText={source === "vault" ? "Nothing in this vault yet" : "No generated documents yet"}
            onPick={(row) => props.onPick(row, source === "vault" ? "VAULT" : "GENERATED")}
          />
        </>
      )}
    </>
  );
}
