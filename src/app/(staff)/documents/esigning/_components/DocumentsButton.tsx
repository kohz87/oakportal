"use client";

import { countNoun } from "@/lib/labels/count-noun";
import type { ListedDocument } from "@/server/esigning/load-envelope-document-list";
import { AnchoredLayer } from "./AnchoredLayer";
import { DocumentList } from "./DocumentList";

// "3 documents": a button that opens the envelope's documents in a small layer. Nothing to open shows "No documents".
export function DocumentsButton({
  envelopeId,
  documents,
  title,
}: {
  envelopeId: string;
  documents: ListedDocument[];
  title: string;
}) {
  if (documents.length === 0) return <span>No documents</span>;
  const text = countNoun(documents.length, "document");
  return (
    <AnchoredLayer
      takesFocus
      label="Documents"
      buttonLabel={`${text} in ${title}`}
      buttonClassName="btn sm"
      button={text}
    >
      <DocumentList envelopeId={envelopeId} documents={documents} />
    </AnchoredLayer>
  );
}
