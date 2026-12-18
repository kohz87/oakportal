"use client";

import { useState } from "react";
import { Card, ConfirmDialog, EmptyState } from "@/components/ui";
import { envelopeFileUrl } from "../_lib/envelope-file-url";
import type { WizardDocument } from "../_lib/wizard-types";
import { EnvelopeDocRow } from "./EnvelopeDocRow";

export interface EnvelopeDocsCardProps {
  envelopeId: string | null;
  documents: WizardDocument[];
  busy: boolean;
  onMove: (from: number, to: number) => void;
  onRemove: (envelopeDocumentId: string) => void;
}

// The documents already in the envelope, in signing order: preview, move and remove. Removing asks first, because the server deletes
// an uploaded or SharePoint copy for good.
export function EnvelopeDocsCard({ envelopeId, documents, busy, onMove, onRemove }: EnvelopeDocsCardProps) {
  const [asking, setAsking] = useState<WizardDocument | null>(null);
  const count = documents.length + (documents.length === 1 ? " document" : " documents");
  const ownFile = asking?.sourceLabel === "Upload" || asking?.sourceLabel === "SharePoint";
  return (
    <Card className="card-chosen" title="In this envelope" subtitle={documents.length > 0 ? count : undefined}>
      {documents.length === 0 ? (
        <EmptyState title="No documents yet" />
      ) : (
        <div className="list">
          {documents.map((document, index) => (
            <EnvelopeDocRow
              key={document.envelopeDocumentId}
              document={document}
              index={index}
              count={documents.length}
              busy={busy}
              previewHref={envelopeFileUrl(envelopeId ?? "", document.envelopeDocumentId)}
              onMove={onMove}
              onRemove={() => setAsking(document)}
            />
          ))}
        </div>
      )}
      <ConfirmDialog
        open={asking !== null}
        title={"Remove " + (asking?.name ?? "this document") + "?"}
        confirmLabel="Remove"
        danger
        pending={busy}
        onCancel={() => setAsking(null)}
        onConfirm={() => {
          if (asking) onRemove(asking.envelopeDocumentId);
          setAsking(null);
        }}
      >
        <p className="mut">{"Any fields placed on it are removed too." + (ownFile ? " The copy kept for this envelope is deleted." : "")}</p>
      </ConfirmDialog>
    </Card>
  );
}
