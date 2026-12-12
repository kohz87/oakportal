"use client";

import { Card, EmptyState, SelectInput } from "@/components/ui";
import type { CopyVisibility, WizardDocument } from "../_lib/wizard-types";

export interface DocumentCopiesCardProps {
  documents: WizardDocument[];
  busy: boolean;
  onVisibility: (documentId: string, visibility: CopyVisibility) => void;
}

// Who gets a copy of each document when the envelope completes. Each change is saved at once.
export function DocumentCopiesCard({ documents, busy, onVisibility }: DocumentCopiesCardProps) {
  return (
    <Card title="Copy goes to" subtitle="For each document, when everyone has signed">
      {documents.length === 0 ? <EmptyState title="No documents yet." /> : null}
      <div className="list">
        {documents.map((document) => (
          <div key={document.envelopeDocumentId} className="li esg-copy-row">
            <span className="a">
              <b>{document.name}</b>
            </span>
            <SelectInput
              aria-label={"Who gets a copy of " + document.name}
              value={document.visibility}
              disabled={busy}
              onChange={(event) => onVisibility(document.envelopeDocumentId, event.currentTarget.value as CopyVisibility)}
              options={[
                { value: "EVERYONE", label: "Everyone in the envelope" },
                { value: "SIGNERS_ONLY", label: "Its signers and you" },
              ]}
            />
          </div>
        ))}
      </div>
      <p className="foot-note">You, the sender, always get every document. Saved as you change it.</p>
    </Card>
  );
}
