"use client";

import { Button } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import { envelopeFileUrl } from "../_lib/envelope-file-url";
import { signersForDocument } from "../_lib/signers-for-document";
import { stripExtension } from "../_lib/strip-extension";
import type { WizardState } from "../_lib/wizard-types";
import { FieldCanvas } from "./FieldCanvas";

export interface ReviewPreviewsProps {
  state: WizardState;
  onEdit: (documentIndex: number) => void;
}

// One preview per document, showing the first page with fields and the boxes placed on it.
export function ReviewPreviews({ state, onEdit }: ReviewPreviewsProps) {
  return (
    <div className="dprev">
      {state.documents.map((document, index) => {
        const documentFields = state.fields.filter((field) => field.documentId === document.envelopeDocumentId);
        const firstPage = documentFields.length > 0 ? Math.min(...documentFields.map((field) => field.page)) : 1;
        const signers = signersForDocument(state.signers, document.envelopeDocumentId);
        const copies = document.visibility === "EVERYONE" ? "everyone" : "its signers only";
        return (
          <div key={document.envelopeDocumentId} className="dprev-i">
            <div className="dprev-s">
              <FieldCanvas
                src={envelopeFileUrl(state.envelopeId ?? "", document.envelopeDocumentId)}
                pageNumber={firstPage}
                fields={documentFields.filter((field) => field.page === firstPage)}
                signers={state.signers}
                selectedKey={null}
                tool={null}
                readOnly
                onPlace={() => undefined}
                onSelect={() => undefined}
                onRect={() => undefined}
                onCommit={() => undefined}
              />
            </div>
            <b>{stripExtension(document.name)}</b>
            <span>
              {signers.map((signer) => signer.name).join(", ") +
                " sign · " +
                countNoun(documentFields.length, "field") +
                " · copy to " +
                copies}
            </span>
            <span className="acts">
              <Button size="sm" onClick={() => onEdit(index)}>
                Edit fields
              </Button>
            </span>
          </div>
        );
      })}
    </div>
  );
}
