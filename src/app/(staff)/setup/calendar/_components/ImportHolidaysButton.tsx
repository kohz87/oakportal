"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { CalendarState } from "../actions/calendar-result";
import { importPublicHolidaysAction } from "../actions/import-public-holidays-action";

export interface ImportHolidaysButtonProps {
  calendarId: string;
}

// Loads the built-in Singapore public holiday list into the calendar and reports the result.
export function ImportHolidaysButton({ calendarId }: ImportHolidaysButtonProps) {
  const [state, formAction, pending] = useActionState<CalendarState, FormData>(importPublicHolidaysAction, null);
  return (
    <form action={formAction} className="svc-inline">
      <input type="hidden" name="calendarId" value={calendarId} />
      <Button type="submit" variant="primary" size="sm" icon="cal" disabled={pending}>
        Import Singapore public holidays
      </Button>
      {state && !state.ok ? <span className="form-error" role="alert">{state.error}</span> : null}
      {state?.ok && state.message ? <span className="foot-note" role="status">{state.message}</span> : null}
    </form>
  );
}
