"use client";

import { Button, Card, Field, SelectInput } from "@/components/ui";
import { FIELD_PRESETS } from "../_lib/field-presets";
import type { FieldKind, WizardField, WizardSigner } from "../_lib/wizard-types";

export interface SelectedFieldCardProps {
  field: WizardField;
  signers: WizardSigner[];
  onSigner: (signerId: string) => void;
  onKind: (kind: FieldKind) => void;
  onDelete: () => void;
  onDone: () => void;
}

// The field that is selected: who it belongs to and what type it is, with delete and done.
export function SelectedFieldCard({ field, signers, onSigner, onKind, onDelete, onDone }: SelectedFieldCardProps) {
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
