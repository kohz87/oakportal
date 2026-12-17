"use client";

import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
import { TextArea } from "@/components/ui/TextArea";
import type { FieldSpec, FieldType } from "@/lib/templates/fields/field-spec";

const TYPE_LABEL: Record<FieldType, string> = {
  text: "Text",
  textarea: "Long text",
  date: "Date",
  time: "Time",
  number: "Number",
  currency: "Amount in S$",
  boolean: "Yes or no",
  choice: "Choice",
};

export interface FieldTypeRowProps {
  spec: FieldSpec;
  type: FieldType | null;
  options: string;
  disabled: boolean;
  onChange: (next: { type: FieldType | null; options: string }) => void;
}

// One field's row on the Field types card: its label, its type (Automatic shows the type it would get), and for a choice its options.
export function FieldTypeRow({ spec, type, options, disabled, onChange }: FieldTypeRowProps) {
  const optionsList = (Object.keys(TYPE_LABEL) as FieldType[]).map((item) => ({ value: item, label: TYPE_LABEL[item] }));
  return (
    <div className="field-type-row">
      <p className="field-type-name">{spec.label}</p>
      <Field label="Type">
        <SelectInput
          disabled={disabled}
          value={type ?? ""}
          options={[{ value: "", label: "Automatic (" + TYPE_LABEL[spec.type].charAt(0).toLowerCase() + TYPE_LABEL[spec.type].slice(1) + ")" }, ...optionsList]}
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
