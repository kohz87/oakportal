"use client";

import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
import { TextArea } from "@/components/ui/TextArea";
import type { FieldSpec, FieldType } from "@/lib/templates/fields/field-spec";
import { FIELD_TYPE_LABELS } from "@/lib/templates/fields/field-type-labels";

export interface FieldTypeRowProps {
  spec: FieldSpec;
  type: FieldType | null;
  options: string;
  disabled: boolean;
  onChange: (next: { type: FieldType | null; options: string }) => void;
}

// One field's row on the Field types card: its label, its type (Automatic shows the type it would get), and for a choice its options.
export function FieldTypeRow({ spec, type, options, disabled, onChange }: FieldTypeRowProps) {
  const optionsList = (Object.keys(FIELD_TYPE_LABELS) as FieldType[]).map((item) => ({ value: item, label: FIELD_TYPE_LABELS[item] }));
  return (
    <div className="field-type-row">
      <p className="field-type-name">{spec.label}</p>
      <Field label="Type">
        <SelectInput
          disabled={disabled}
          value={type ?? ""}
          options={[{ value: "", label: "Automatic (" + FIELD_TYPE_LABELS[spec.type].charAt(0).toLowerCase() + FIELD_TYPE_LABELS[spec.type].slice(1) + ")" }, ...optionsList]}
          onChange={(event) => {
            const next = event.target.value === "" ? null : (event.target.value as FieldType);
            onChange({ type: next, options });
          }}
        />
      </Field>
      {type === "choice" ? (
        <Field label="Options">
          <TextArea
            disabled={disabled}
            rows={4}
            value={options}
            placeholder="One option per line"
            onChange={(event) => onChange({ type, options: event.target.value })}
          />
        </Field>
      ) : null}
    </div>
  );
}
