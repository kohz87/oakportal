"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { Button, DateInput, Field, TextArea, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { addHolidayAction } from "../actions/add-holiday-action";
import { FieldMessages } from "../../../_shared/FieldMessages";

export interface AddHolidayFormProps {
  calendarId: string;
  onDone: () => void;
}

// A manual holiday: a Singapore calendar day, a name and an optional note.
export function AddHolidayForm({ calendarId, onDone }: AddHolidayFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(addHolidayAction, null);
  useSavedToast(state, "Holiday added");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form action={formAction} className="svc-form">
      <input type="hidden" name="calendarId" value={calendarId} />
      <Field label="Date">
        <DateInput name="date" required />
      </Field>
      <FieldMessages name="date" messages={errors.date} />
      <Field label="Name">
        <TextInput name="name" required maxLength={100} autoComplete="off" />
      </Field>
      <FieldMessages name="name" messages={errors.name} />
      <Field label="Note">
        <TextArea name="description" rows={2} />
      </Field>
      <FieldMessages name="description" messages={errors.description} />
      <p className="form-error" role="alert">{formSummaryText(state, ["date", "name", "description"])}</p>
      <div className="acts">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Add holiday
        </Button>
      </div>
    </form>
  );
}
