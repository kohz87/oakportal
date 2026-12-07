"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect } from "react";
import { addCalendarDays } from "@/lib/deadlines/add-calendar-days";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { formatDayKey } from "@/lib/time/format-day-key";
import { Button, DateInput, Field, TextArea } from "@/components/ui";
import { FieldMessages } from "../../../_shared/FieldMessages";
import type { ActionState } from "../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { deferOccurrenceAction } from "../actions/defer-occurrence-action";

export interface DeferFormProps {
  occurrenceId: string;
  currentDate: string;
  onDone: () => void;
}

// Moves the expected date of one open occurrence. The calculated date is kept in the record.
export function DeferForm({ occurrenceId, currentDate, onDone }: DeferFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(deferOccurrenceAction, null);
  useSavedToast(state, "Occurrence deferred");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <input type="hidden" name="id" value={occurrenceId} />
      <Field label="New expected date">
        <DateInput name="date" required min={[addCalendarDays(singaporeDayKey(new Date()), 1), addCalendarDays(currentDate, 1)].sort().at(-1)} />
        <FieldMessages name="date" messages={errors.date} />
      </Field>
      <p className="foot-note">Now expected {formatDayKey(currentDate)}. Choose a date after today and after that date.</p>
      <Field label="Reason">
        <TextArea name="reason" required rows={2} maxLength={1000} placeholder="For example: client asked to wait for the audit" />
        <FieldMessages name="reason" messages={errors.reason} />
      </Field>
      <p className="form-error" role="alert">{formSummaryText(state, ["date", "reason"])}</p>
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Defer</Button>
      </div>
    </form>
  );
}
