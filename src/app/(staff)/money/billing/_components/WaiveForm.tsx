"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import { FieldMessages } from "../../../_shared/FieldMessages";
import type { ActionState } from "../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { waiveOccurrenceAction } from "../actions/waive-occurrence-action";

export interface WaiveFormProps {
  occurrenceId: string;
  onDone: () => void;
}

// Waives one open occurrence. The reason is kept in the audit log.
export function WaiveForm({ occurrenceId, onDone }: WaiveFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(waiveOccurrenceAction, null);
  useSavedToast(state, "Occurrence waived");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form action={formAction} className="svc-form">
      <input type="hidden" name="id" value={occurrenceId} />
      <Field label="Reason (kept in the audit log)">
        <TextArea name="reason" required rows={3} maxLength={1000} placeholder="For example: goodwill after the late filing" />
      </Field>
      <FieldMessages name="reason" messages={errors.reason} />
      <p className="form-error" role="alert">{formSummaryText(state, ["reason"])}</p>
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Waive</Button>
      </div>
    </form>
  );
}
