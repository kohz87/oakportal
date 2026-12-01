"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useActionState, useState } from "react";
import { Button, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import type { FormFieldType } from "@/generated/prisma/enums";
import { updateFormFieldAction } from "../actions/update-form-field-action";
import type { FormActionState } from "../../../_lib/form-action-state";
import { CHOICE_TYPES, FIELD_TYPE_LABEL } from "../../../_lib/field-type-label";

export interface EditableField {
  id: string;
  key: string;
  label: string | null;
  type: FormFieldType;
  isRequired: boolean;
  choices: string[];
  mapTo: string | null;
  presetId: string | null;
  condition: { fieldKey: string; equals: string } | null;
}

export interface FieldGeneralFormProps {
  formId: string;
  field: EditableField;
  earlierFields: { key: string; label: string }[];
}

// Wording, required, the choices for a choice question, and a condition on an earlier question.
export function FieldGeneralForm({ formId, field, earlierFields }: FieldGeneralFormProps) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(updateFormFieldAction, null);
  useSavedToast(state, "Question saved");
  const [conditionKey, setConditionKey] = useState(field.condition?.fieldKey ?? "");
  const isChoice = CHOICE_TYPES.includes(field.type);
  const conditionOptions = [{ value: "", label: "Always shown" }, ...earlierFields.map((f) => ({ value: f.key, label: f.label }))];
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="fieldId" value={field.id} />
      <p className="foot-note">{FIELD_TYPE_LABEL[field.type]}</p>
      <Field label="Label">
        <TextInput name="label" required maxLength={200} defaultValue={field.label ?? ""} />
      </Field>
      <label className="field row-center">
        <input type="checkbox" name="isRequired" defaultChecked={field.isRequired} /> Required
      </label>
      {isChoice ? (
        <Field label="Choices, one per line">
          <TextArea name="choices" rows={5} defaultValue={field.choices.join("\n")} />
        </Field>
      ) : null}
      {earlierFields.length > 0 ? (
        <>
          <Field label="Show this question when">
            <SelectInput name="conditionFieldKey" options={conditionOptions} value={conditionKey} onChange={(event) => setConditionKey(event.target.value)} />
          </Field>
          {conditionKey ? (
            <Field label="Answer is">
              <TextInput name="conditionEquals" maxLength={200} defaultValue={field.condition?.equals ?? ""} required />
            </Field>
          ) : null}
        </>
      ) : null}
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>Save question</Button>
      </div>
    </form>
  );
}
