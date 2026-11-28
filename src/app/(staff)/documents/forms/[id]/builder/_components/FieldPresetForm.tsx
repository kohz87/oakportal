"use client";

import { FormError } from "@/app/(staff)/_shared/FormError";
import { useActionState } from "react";
import { Button, Field, SelectInput } from "@/components/ui";
import { setFieldPresetAction } from "../actions/set-field-preset-action";
import type { FormActionState } from "../../../_lib/form-action-state";
import { CHOICE_TYPES } from "../../../_lib/field-type-label";
import type { EditableField } from "./FieldGeneralForm";
import type { FormPresetOption } from "./preset-option";

export interface FieldPresetFormProps {
  formId: string;
  field: EditableField;
  presets: FormPresetOption[];
}

// Fills a choice question from a saved option list (its entries are copied into the question).
export function FieldPresetForm({ formId, field, presets }: FieldPresetFormProps) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(setFieldPresetAction, null);
  if (!CHOICE_TYPES.includes(field.type)) return null;
  const options = [{ value: "", label: "No list" }, ...presets.map((preset) => ({ value: preset.id, label: preset.name + " (" + preset.optionCount + ")" }))];
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="fieldId" value={field.id} />
      <Field label="Option list">
        <SelectInput name="presetId" options={options} defaultValue={field.presetId ?? ""} />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" disabled={pending}>Use this list</Button>
      </div>
    </form>
  );
}
