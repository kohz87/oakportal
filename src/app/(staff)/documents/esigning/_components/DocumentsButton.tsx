"use client";

import { Icon } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { ListedDocument } from "@/server/esigning/load-envelope-document-list";
import { AnchoredLayer } from "./AnchoredLayer";
import { DocumentList } from "./DocumentList";
import { EmptyCell } from "./EmptyCell";

// An icon and the number of documents: a button that opens them in a small layer. "3 documents" is its accessible name and hover
// text. An envelope with none shows an empty cell.
export function DocumentsButton({
  envelopeId,
  documents,
  title,
}: {
  envelopeId: string;
  documents: ListedDocument[];
  title: string;
}) {
  if (documents.length === 0) return <EmptyCell title="No documents" />;
  const text = countNoun(documents.length, "document");
  return (
    <AnchoredLayer
      takesFocus
      label="Documents"
      buttonLabel={`${text} in ${title}`}
      buttonTitle={text}
      buttonClassName="esg-docs"
      button={
        <>
          <Icon name="docs" size={14} />
          {documents.length}
        </>
      }
    >
      <DocumentList envelopeId={envelopeId} documents={documents} />
    </AnchoredLayer>
  );
}
