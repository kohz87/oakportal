"use client";

// One document's preview on step 5: page turning, a larger view, and Edit fields. Its box has the same shape for every document.
import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import { envelopeFileUrl } from "../_lib/envelope-file-url";
import { stripExtension } from "../_lib/strip-extension";
import type { WizardState } from "../_lib/wizard-types";
import { PreviewPage } from "./PreviewPage";

export interface ReviewPreviewProps {
  state: WizardState;
  documentIndex: number;
  onEdit: (documentIndex: number) => void;
}

export function ReviewPreview({ state, documentIndex, onEdit }: ReviewPreviewProps) {
  const doc = state.documents[documentIndex];
  const name = stripExtension(doc.name);
  const src = envelopeFileUrl(state.envelopeId ?? "", doc.envelopeDocumentId);
  const fields = state.fields.filter((field) => field.documentId === doc.envelopeDocumentId);
  const [page, setPage] = useState(() => (fields.length > 0 ? Math.min(...fields.map((field) => field.page)) : 1));
  const [large, setLarge] = useState(false);
  const pageCount = doc.pageCount;

  const pageRow = (
    <div className="vnav">
      <Button size="sm" aria-label={"Previous page of " + name} disabled={page <= 1} onClick={() => setPage(page - 1)}>
        Previous
      </Button>
      <span>{`Page ${page} of ${pageCount}`}</span>
      <Button size="sm" aria-label={"Next page of " + name} disabled={page >= pageCount} onClick={() => setPage(page + 1)}>
        Next
      </Button>
    </div>
  );

  return (
    <div className="dprev-i">
      <div className="esg-prev">
        <PreviewPage src={src} page={page} fields={fields} signers={state.signers} />
        <button type="button" className="esg-prev-open" aria-label={"Open a larger preview of " + name} onClick={() => setLarge(true)} />
      </div>
      {pageRow}
      <b>{name}</b>
      <span>{countNoun(fields.length, "field")}</span>
      <span>{doc.visibility === "SIGNERS_ONLY" ? "Copy to its signers and you" : "Copy to everyone"}</span>
      <span className="acts">
        <Button size="sm" onClick={() => onEdit(documentIndex)}>
          Edit fields
        </Button>
      </span>
      {large ? (
        <Dialog open onClose={() => setLarge(false)} label={name} keepWhenTyped>
          <div className="esg-preview-large">
            <h2>{name}</h2>
            <PreviewPage src={src} page={page} fields={fields} signers={state.signers} />
            {pageRow}
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
