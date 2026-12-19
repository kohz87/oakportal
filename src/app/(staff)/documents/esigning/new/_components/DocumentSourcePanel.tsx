"use client";

import { useEffect, useState } from "react";
import type { PickerDocument } from "../_lib/picker-types";
import { PickerDocumentsTab } from "./PickerDocumentsTab";
import { sharePointPickerKey } from "./share-point-picker-key";
import { SharePointPicker } from "./SharePointPicker";
import { SourceSeg } from "./SourceSeg";
import { UploadDropZone } from "./UploadDropZone";
import { useHeldPanelHeight } from "./use-held-panel-height";

export type SourceChoice = "vault" | "generated" | "sharepoint" | "upload";

export interface DocumentSourcePanelProps {
  addedSourceIds: ReadonlySet<string>;
  busy: boolean;
  onPick: (row: PickerDocument, source: "VAULT" | "GENERATED") => void;
  onUpload: (files: File[]) => void;
  /** The envelope's company, which decides the SharePoint folder to browse; null browses the clients folder. */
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
  // The panel keeps the height of the tab it replaces until the new one has its content, so the bar and cards below do not jump.
  const held = useHeldPanelHeight(source + "|" + (props.companyId ?? ""));
  const { settle } = held;
  // The upload tab has nothing to wait for.
  useEffect(() => {
    if (source === "upload") settle();
  }, [source, props.companyId, settle]);
  return (
    <>
      <div className="tools esg-wrap">
        <SourceSeg value={source} onChange={setSource} sharePointOn={props.sharePointOn} />
      </div>
      <div ref={held.ref} style={held.style} className="esg-source-panel" role="tabpanel" id="doc-source-panel" aria-labelledby={"doc-source-tab-" + source}>
        {source === "upload" ? (
          <UploadDropZone busy={props.busy} onUpload={props.onUpload} />
        ) : source === "sharepoint" ? (
          <SharePointPicker key={sharePointPickerKey(props.companyId)} envelopeId={props.envelopeId} companyId={props.companyId} busy={props.busy} canLinkFolder={props.canLinkFolder} addedSourceIds={props.addedSourceIds} onAdd={props.onAddSharePoint} onSettled={settle} />
        ) : (
          <PickerDocumentsTab
            key={source + "|" + (props.companyId ?? "")}
            source={source === "vault" ? "VAULT" : "GENERATED"}
            companyId={props.companyId}
            query={query}
            onQuery={setQuery}
            addedSourceIds={props.addedSourceIds}
            busy={props.busy}
            onSettled={settle}
            onPick={(row) => props.onPick(row, source === "vault" ? "VAULT" : "GENERATED")}
          />
        )}
      </div>
    </>
  );
}
