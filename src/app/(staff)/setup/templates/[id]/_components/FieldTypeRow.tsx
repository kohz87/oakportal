"use client";

import { PersonGroupsField } from "@/components/editor/fields/PersonGroupsField";
import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
import { TextArea } from "@/components/ui/TextArea";
import { TextInput } from "@/components/ui/TextInput";
import type { FieldSpec, FieldType } from "@/lib/templates/fields/field-spec";
import { FIELD_TYPE_LABELS } from "@/lib/templates/fields/field-type-labels";

export interface FieldTypeRowProps {
  spec: FieldSpec;
  type: FieldType | null;
  options: string;
  disabled: boolean;
  /** The person question whose pick fills this value in, when one does. */
  suppliedBy?: string;
  onChange: (next: { type: FieldType | null; options: string }) => void;
}

// One field's row on the Field types card: its label, its type (Automatic shows the type it would get), for a choice its options, for a person who may
// be picked, for a fee the service it comes from. A value filled in from a picked person has no type to set.
export function FieldTypeRow({ spec, type, options, disabled, suppliedBy, onChange }: FieldTypeRowProps) {
  const chosen = options.split("\n").filter(Boolean);
  const optionsList = (Object.keys(FIELD_TYPE_LABELS) as FieldType[]).map((item) => ({ value: item, label: FIELD_TYPE_LABELS[item] }));
  // Once a type is set here, the one Automatic would give is not known on this page. The only choice ever guessed is Yes or No.
  const given = FIELD_TYPE_LABELS[spec.source === "inferred" && spec.type === "choice" ? "boolean" : spec.type];
  const automatic = spec.source === "set" ? "Automatic" : "Automatic (" + given.charAt(0).toLowerCase() + given.slice(1) + ")";
  return (
    <div className="field-type-row">
      <p className="field-type-name">{spec.label}</p>
      {suppliedBy ? <p className="foot-note">{"Filled in from the person chosen for " + suppliedBy + "."}</p> : <Field label="Type">
        <SelectInput
          disabled={disabled}
          value={type ?? ""}
          options={[{ value: "", label: automatic }, ...optionsList]}
          onChange={(event) => {
            const next = event.target.value === "" ? null : (event.target.value as FieldType);
            // Options mean something else for each of these types, so they start empty.
            onChange({ type: next, options: [type, next].some((item) => item === "person" || item === "fee") ? "" : options });
          }}
        />
      </Field>}
      {type === "person" && !suppliedBy ? (
        <PersonGroupsField chosen={chosen} disabled={disabled} onChange={(groups) => onChange({ type, options: groups.join("\n") })} />
      ) : null}
      {type === "fee" ? (
        <Field label="Service (optional)">
          <TextInput disabled={disabled} value={options} maxLength={200} placeholder="e.g. Nominee director service" onChange={(event) => onChange({ type, options: event.target.value })} />
          <span className="foot-note">The service&apos;s fee is filled in when it has just one.</span>
        </Field>
      ) : null}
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
