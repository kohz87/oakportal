"use client";

import { Button, Dialog } from "@/components/ui";
import type { WizardDocument } from "../_lib/wizard-types";

export interface CompanyChangeDialogProps {
  open: boolean;
  /** The company being changed to; null makes the envelope ad hoc. */
  companyName: string | null;
  documents: WizardDocument[];
  pending: boolean;
  onKeep: () => void;
  onRemove: () => void;
  onCancel: () => void;
}

// Asks before a company change leaves documents of the old company in the envelope: keep them, remove them, or cancel.
export function CompanyChangeDialog({ open, companyName, documents, pending, onKeep, onRemove, onCancel }: CompanyChangeDialogProps) {
  const heading = companyName === null ? "Remove the company from this envelope?" : "Change the company to " + companyName + "?";
  return (
    <Dialog open={open} onClose={onCancel} label={heading}>
      <h2>{heading}</h2>
      <p>These documents belong to another company:</p>
      <ul className="stack">
        {documents.map((doc) => (
          <li key={doc.envelopeDocumentId}>{doc.name}</li>
        ))}
      </ul>
      <p className="foot-note">Removing them also removes the fields placed on them. Uploaded and SharePoint files stay.</p>
      <div className="acts end">
        <Button onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button variant="primary" onClick={onKeep} disabled={pending}>
          Keep them
        </Button>
        <Button variant="danger" onClick={onRemove} disabled={pending}>
          Remove them
        </Button>
      </div>
    </Dialog>
  );
}
