"use client";

import { Button, Card, EmptyState } from "@/components/ui";
import type { WizardDocument } from "../_lib/wizard-types";

export interface EnvelopeDocsCardProps {
  documents: WizardDocument[];
  busy: boolean;
  onRemove: (envelopeDocumentId: string) => void;
}

// The documents already in the envelope, with a remove button for each.
export function EnvelopeDocsCard({ documents, busy, onRemove }: EnvelopeDocsCardProps) {
  const count = documents.length + (documents.length === 1 ? " document" : " documents");
  return (
    <Card title="In this envelope" subtitle={count}>
      {documents.length === 0 ? (
        <EmptyState title="Add documents from the left" />
      ) : (
        <div className="list">
          {documents.map((document) => (
            <div key={document.envelopeDocumentId} className="li">
              <span className="a">
                <b>{document.name}</b>
                <span>{document.sourceLabel + " · " + document.pageCount + (document.pageCount === 1 ? " page" : " pages")}</span>
              </span>
              <Button size="sm" disabled={busy} onClick={() => onRemove(document.envelopeDocumentId)}>
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
