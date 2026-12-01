"use client";

import { Button, SelectInput } from "@/components/ui";
import type { WizardSigner } from "../_lib/wizard-types";

export interface FieldActionBarProps {
  summary: string;
  signerId: string;
  signers: WizardSigner[];
  onSigner: (signerId: string) => void;
  onDelete: () => void;
  onDone: () => void;
  // In the full screen page it sits in the layout instead of being fixed to the screen, and shows on every width.
  inline?: boolean;
}

// Phones only (the stylesheet hides it on wider screens): a bar at the bottom of the screen while a field is selected,
// because the side cards sit below the whole page there. It stays clear of the Ask Score button and the phone dock.
export function FieldActionBar({ summary, signerId, signers, onSigner, onDelete, onDone, inline = false }: FieldActionBarProps) {
  return (
    <div className={"fld-actbar" + (inline ? " inline" : "")} role="region" aria-label="Selected field actions">
      <b className="fld-actbar-text">{summary}</b>
      <div className="fld-actbar-acts">
        {signers.length > 1 ? (
          <SelectInput
            aria-label="Change signer"
            value={signerId}
            onChange={(event) => onSigner(event.currentTarget.value)}
            options={signers.map((signer) => ({ value: signer.id, label: signer.name }))}
          />
        ) : null}
        <Button variant="danger" aria-label="Delete field" onClick={onDelete}>
          Delete
        </Button>
        <Button variant="primary" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}
