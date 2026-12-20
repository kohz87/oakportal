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
        <SelectInput name="presetId" options={options} defaultValue={field.linkedPresetId ?? ""} />
      </Field>
      <p className="foot-note">
        {field.linkedPresetId
          ? "This question uses the list, so changes to the list reach it. Choose No list to keep its choices as your own copy."
          : field.copiedPresetId
            ? "This question holds a copy of a list, so later changes to the list do not reach it. Choose the list again to use the list itself."
            : "Choosing a list makes the question use that list, and later changes to the list reach it."}
      </p>
    </div>
  );
}
