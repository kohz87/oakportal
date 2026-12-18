"use client";

import { Button, SelectInput } from "@/components/ui";
import type { FieldKind, WizardSigner } from "../_lib/wizard-types";
import { ToggleRow } from "./ToggleRow";

export interface FieldActionBarProps {
  summary: string;
  signerId: string;
  signers: WizardSigner[];
  onSigner: (signerId: string) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onDone: () => void;
  // The selected field's type; a checkbox also shows whether it must be ticked.
  kind: FieldKind;
  required: boolean;
  onRequired: (required: boolean) => void;
  // In the full screen page it sits in the layout instead of being fixed to the screen, and shows on every width.
  inline?: boolean;
}

// Below 960px (the stylesheet hides it on wider screens): a bar at the bottom of the screen while a field is selected,
// because the side cards sit below the whole page there. It stays clear of the side rail, the Ask Score button and the phone dock.
export function FieldActionBar({ summary, signerId, signers, onSigner, onDelete, onDuplicate, onDone, kind, required, onRequired, inline = false }: FieldActionBarProps) {
  return (
    <div className={"fld-actbar" + (inline ? " inline" : "")} role="region" aria-label="Selected field actions">
      <b className="fld-actbar-text">{summary}</b>
      {kind === "CHECKBOX" ? <ToggleRow checked={required} label="Must be ticked" onChange={onRequired} /> : null}
      {signers.length > 1 ? (
        <label className="fld-actbar-signer">
          <span>This field belongs to</span>
          <SelectInput
            value={signerId}
            onChange={(event) => onSigner(event.currentTarget.value)}
            options={signers.map((signer) => ({ value: signer.id, label: signer.name }))}
          />
        </label>
      ) : null}
      <div className="fld-actbar-acts">
        <Button onClick={onDuplicate}>Duplicate</Button>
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
