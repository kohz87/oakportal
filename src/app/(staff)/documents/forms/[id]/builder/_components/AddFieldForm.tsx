"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useActionState, useEffect, useState } from "react";
import { Button, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { addFormFieldAction } from "../actions/add-form-field-action";
import type { FormActionState } from "../../../_lib/form-action-state";
import { CHOICE_TYPES, FIELD_TYPE_OPTIONS } from "../../../_lib/field-type-label";

// Adds a question at the end of the form. Choices are read only for choice types.
export function AddFieldForm({ formId, onClose }: { formId: string; onClose: () => void }) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(addFormFieldAction, null);
  useSavedToast(state, "Question added");
  const [type, setType] = useState("SHORT_TEXT");
  // A saved question closes the dialog: the new question is in the list behind it.
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="formId" value={formId} />
      <Field label="Question type">
        <SelectInput name="type" options={FIELD_TYPE_OPTIONS} value={type} onChange={(event) => setType(event.target.value)} />
      </Field>
      <Field label="Label">
        <TextInput name="label" required maxLength={200} placeholder="For example: Full name" />
      </Field>
      <label className="field row-center">
        <input type="checkbox" name="isRequired" /> Required
      </label>
      {CHOICE_TYPES.some((choiceType) => choiceType === type) ? (
        <Field label={type === "DROPDOWN" ? "Choices, one per line" : "Choices, one per line (at least 2 different)"}>
          <TextArea name="choices" rows={3} />
        </Field>
      ) : null}
      <FormError state={state} />
      <div className="acts">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Add question</Button>
      </div>
    </form>
  );
}
