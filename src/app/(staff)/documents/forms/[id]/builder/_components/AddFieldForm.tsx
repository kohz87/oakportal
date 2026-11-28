"use client";

import { FormError } from "@/app/(staff)/_shared/FormError";
import { useActionState } from "react";
import { Button, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { addFormFieldAction } from "../actions/add-form-field-action";
import type { FormActionState } from "../../../_lib/form-action-state";
import { FIELD_TYPE_OPTIONS } from "../../../_lib/field-type-label";

// Adds a question at the end of the form. Choices are read only for choice types.
export function AddFieldForm({ formId, onClose }: { formId: string; onClose: () => void }) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(addFormFieldAction, null);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="formId" value={formId} />
      <Field label="Question type">
        <SelectInput name="type" options={FIELD_TYPE_OPTIONS} defaultValue="SHORT_TEXT" />
      </Field>
      <Field label="Label">
        <TextInput name="label" required maxLength={200} placeholder="Full name" />
      </Field>
      <label className="field row-center">
        <input type="checkbox" name="isRequired" /> Required
      </label>
      <Field label="Choices, one per line (choice questions only)">
        <TextArea name="choices" rows={3} />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Add question</Button>
      </div>
    </form>
  );
}
