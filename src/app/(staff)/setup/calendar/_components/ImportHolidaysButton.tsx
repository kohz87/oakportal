"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { CalendarState } from "../actions/calendar-result";
import { importPublicHolidaysAction } from "../actions/import-public-holidays-action";

export interface ImportHolidaysButtonProps {
  calendarId: string;
}

// "Check for updates" (mockup): loads the built-in Singapore public holiday list into the calendar, adding what is new
// and never touching holidays added by hand, and reports the result.
export function ImportHolidaysButton({ calendarId }: ImportHolidaysButtonProps) {
  const [state, formAction, pending] = useActionState<CalendarState, FormData>(importPublicHolidaysAction, null);
  return (
    <form action={formAction} className="svc-inline">
      <input type="hidden" name="calendarId" value={calendarId} />
      <Button type="submit" icon="cal" disabled={pending}>
        Check for updates
      </Button>
      {state && !state.ok ? <span className="form-error" role="alert">{state.error}</span> : null}
      {state?.ok && state.message ? <span className="foot-note" role="status">{state.message}</span> : null}
    </form>
  );
}
