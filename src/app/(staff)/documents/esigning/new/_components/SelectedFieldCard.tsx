"use client";

import { Button, Card, Field, SelectInput } from "@/components/ui";
import { signFieldLabel } from "@/app/(public)/s/[token]/_lib/sign-field-label";
import { FIELD_PRESETS } from "../_lib/field-presets";
import type { FieldKind, WizardField, WizardSigner } from "../_lib/wizard-types";
import { FieldNameInput } from "./FieldNameInput";
import { ToggleRow } from "./ToggleRow";

export interface SelectedFieldCardProps {
  field: WizardField;
  signers: WizardSigner[];
  onSigner: (signerId: string) => void;
  onKind: (kind: FieldKind) => void;
  // Typing changes the wizard's copy; commit saves it (on leaving the box or Enter).
  onName: (label: string) => void;
  onNameCommit: () => void;
  onRequired: (required: boolean) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  // Given when the document has more than one page.
  onCopyToAll?: () => void;
  onDone: () => void;
}

// The field that is selected: who it belongs to, its type, its name and (a checkbox) whether it must be ticked.
export function SelectedFieldCard({ field, signers, onSigner, onKind, onName, onNameCommit, onRequired, onDelete, onDuplicate, onCopyToAll, onDone }: SelectedFieldCardProps) {
  return (
    <Card title="Selected field">
      <Field label="Belongs to">
        <SelectInput
          aria-label="Signer for this field"
          value={field.signerId}
          onChange={(event) => onSigner(event.currentTarget.value)}
          options={signers.map((signer) => ({ value: signer.id, label: signer.name }))}
        />
      </Field>
      <Field label="Type">
        <SelectInput
          aria-label="Field type"
          value={field.kind}
          onChange={(event) => onKind(event.currentTarget.value as FieldKind)}
          options={FIELD_PRESETS.map((preset) => ({ value: preset.kind, label: preset.label }))}
        />
      </Field>
      <Field label="Name">
        <FieldNameInput key={field.key} value={field.label} placeholder={signFieldLabel(field.kind, null)} onName={onName} onCommit={onNameCommit} />
      </Field>
      {field.kind === "CHECKBOX" ? <ToggleRow checked={field.required} label="Must be ticked" onChange={onRequired} /> : null}
      <div className="acts">
        <Button size="sm" title="Duplicate (Ctrl+D)" onClick={onDuplicate}>
          Duplicate
        </Button>
        {onCopyToAll ? (
          <Button size="sm" onClick={onCopyToAll}>
            Copy to all pages
          </Button>
        ) : null}
      </div>
      <div className="acts">
        <Button variant="danger" size="sm" onClick={onDelete}>
          Delete field
        </Button>
        <Button size="sm" onClick={onDone}>
          Done
        </Button>
      </div>
    </Card>
  );
}
