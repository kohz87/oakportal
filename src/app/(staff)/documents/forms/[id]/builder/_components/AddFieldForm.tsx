"use client";

import { useEffect, useId, useState } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { Button, Field, SelectInput, TextArea, TextInput, TogglePill } from "@/components/ui";
import { addFormFieldAction } from "../actions/add-form-field-action";
import type { FormActionState } from "../../../_lib/form-action-state";
import { CHOICE_TYPES, FIELD_TYPE_OPTIONS } from "../../../_lib/field-type-label";

const SHOWN_KEYS = ["type", "label", "choices"];

// Adds a question at the end of the form, or directly below the question it is opened from. Choices are read only for choice types. A missing label shows its message under the
// box (no browser pop-up), and the typed text stays after a refusal.
export function AddFieldForm({ formId, afterFieldId, onClose }: { formId: string; afterFieldId?: string; onClose: () => void }) {
  const { state, blocked, formProps } = useKeptForm<FormActionState>(addFormFieldAction, null, "Question added");
  const [type, setType] = useState("SHORT_TEXT");
  const labelErrorId = useId();
  // A saved question closes the dialog: the new question is in the list behind it.
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="stack">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      <input type="hidden" name="formId" value={formId} />
      {afterFieldId ? <input type="hidden" name="afterFieldId" value={afterFieldId} /> : null}
      <Field label="Question type">
        <SelectInput name="type" options={FIELD_TYPE_OPTIONS} value={type} onChange={(event) => setType(event.target.value)} />
        <FieldMessages name="type" messages={errors.type} />
      </Field>
      <Field label="Label">
        <TextInput
          name="label"
          required
          maxLength={1000}
          placeholder="For example: Full name"
          aria-invalid={errors.label?.length ? true : undefined}
          aria-describedby={errors.label?.length ? labelErrorId : undefined}
        />
        <FieldMessages id={labelErrorId} name="label" messages={errors.label} />
      </Field>
      <TogglePill name="isRequired" label="Required" />
      {CHOICE_TYPES.some((choiceType) => choiceType === type) ? (
        <Field label={type === "DROPDOWN" ? "Choices, one per line" : "Choices, one per line (at least 2 different)"}>
          <TextArea name="choices" rows={3} />
          <FieldMessages name="choices" messages={errors.choices} />
        </Field>
      ) : null}
      <div className="acts">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Add question</Button>
      </div>
    </form>
  );
}
