"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { calendarHref } from "../_lib/calendar-href";
import type { CalendarState } from "../actions/calendar-result";
import { createCalendarAction } from "../actions/create-calendar-action";
import { FieldMessages } from "../../../_shared/FieldMessages";
import { formSummaryText } from "../../../_shared/form-summary-text";

export interface AddCalendarFormProps {
  onDone: () => void;
}

// Creates a Singapore business calendar and opens it. New calendars start with Saturday and Sunday as weekend days.
export function AddCalendarForm({ onDone }: AddCalendarFormProps) {
  const router = useRouter();
  const { state, blocked, formProps } = useKeptForm<CalendarState>(createCalendarAction, null);
  useSavedToast(state, "Calendar added");
  useEffect(() => {
    if (state?.ok) {
      onDone();
      if (state.id) router.push(calendarHref(state.id));
    }
  }, [state, onDone, router]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <Field label="Calendar name">
        <TextInput name="name" required maxLength={100} autoComplete="off" placeholder="Singapore Business Calendar" />
        <FieldMessages name="name" messages={errors.name} />
      </Field>
      <p className="form-error" role="alert">{formSummaryText(state, ["name"])}</p>
      <div className="acts">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Add calendar
        </Button>
      </div>
    </form>
  );
}
