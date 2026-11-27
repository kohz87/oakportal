"use client";

import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { PARAMETER_TYPE_OPTIONS, type ParameterDraft, type ParameterType } from "../_lib/parameter-draft";
import { InlineErrors } from "./InlineErrors";

export interface ParameterRowProps {
  value: ParameterDraft;
  errors: string[];
  onChange: (next: ParameterDraft) => void;
  onRemove: () => void;
}

// One parameter of the rule: a value the person supplies when the rule is applied.
export function ParameterRow({ value, errors, onChange, onRemove }: ParameterRowProps) {
  const set = (patch: Partial<ParameterDraft>) => onChange({ ...value, ...patch });
  return (
    <div className="stack form-gap">
      <Field label="Key">
        <TextInput value={value.key} onChange={(event) => set({ key: event.target.value })} />
      </Field>
      <Field label="Label">
        <TextInput value={value.label} onChange={(event) => set({ label: event.target.value })} />
      </Field>
      <Field label="Type">
        <SelectInput options={PARAMETER_TYPE_OPTIONS} value={value.type} onChange={(event) => set({ type: event.target.value as ParameterType })} />
      </Field>
      <label className="field">
        <input type="checkbox" checked={value.required} onChange={(event) => set({ required: event.target.checked })} />
        Required
      </label>
      <Field label="Help text">
        <TextInput value={value.description} onChange={(event) => set({ description: event.target.value })} />
      </Field>
      {value.type === "ENUM" ? (
        <Field label="Choices, separated by commas">
          <TextInput value={value.options} onChange={(event) => set({ options: event.target.value })} />
        </Field>
      ) : null}
      <InlineErrors messages={errors} />
      <div className="acts">
        <Button size="sm" variant="ghost" onClick={onRemove}>Remove parameter</Button>
      </div>
    </div>
  );
}
