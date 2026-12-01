"use client";

import { Field, SelectInput } from "@/components/ui";
import type { EditableField } from "../_lib/editable-field";
import type { FormPresetOption } from "./preset-option";

export interface FieldPresetFieldsProps {
  field: EditableField;
  presets: FormPresetOption[];
}

// The options tab of the question panel: fill a choice question from a saved option list. It has no Save of its own.
export function FieldPresetFields({ field, presets }: FieldPresetFieldsProps) {
  const options = [{ value: "", label: "No list" }, ...presets.map((preset) => ({ value: preset.id, label: preset.name + " (" + preset.optionCount + ")" }))];
  return (
    <div className="stack">
      <Field label="Option list">
        <SelectInput name="presetId" options={options} defaultValue={field.presetId ?? ""} />
      </Field>
      <p className="foot-note">Choosing a list replaces the choices on the first tab when you save.</p>
    </div>
  );
}
