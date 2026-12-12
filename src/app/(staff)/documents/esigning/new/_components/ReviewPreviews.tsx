"use client";

import type { WizardState } from "../_lib/wizard-types";
import { ReviewPreview } from "./ReviewPreview";

export interface ReviewPreviewsProps {
  state: WizardState;
  onEdit: (documentIndex: number) => void;
}

// One preview per document, all the same size.
export function ReviewPreviews({ state, onEdit }: ReviewPreviewsProps) {
  return (
    <div className="dprev">
      {state.documents.map((document, index) => (
        <ReviewPreview key={document.envelopeDocumentId} state={state} documentIndex={index} onEdit={onEdit} />
      ))}
    </div>
  );
}
