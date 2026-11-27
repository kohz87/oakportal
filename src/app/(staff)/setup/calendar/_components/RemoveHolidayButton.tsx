"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { removeHolidayAction } from "../actions/remove-holiday-action";

export interface RemoveHolidayButtonProps {
  calendarId: string;
  date: string;
  name: string;
}

const IDLE: ActionResult = { ok: false, error: "", fieldErrors: {} };

// Removes one holiday after a confirmation. A refusal shows next to the button.
export function RemoveHolidayButton({ calendarId, date, name }: RemoveHolidayButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>((previous, formData) => {
    if (!window.confirm("Remove " + name + " from this calendar?")) return Promise.resolve(previous ?? IDLE);
    return removeHolidayAction(previous, formData);
  }, null);
  return (
    <form action={formAction} className="svc-inline">
      <input type="hidden" name="calendarId" value={calendarId} />
      <input type="hidden" name="date" value={date} />
      <Button type="submit" size="sm" variant="ghost" disabled={pending}>
        Remove
      </Button>
      {state && !state.ok && state.error ? <span className="form-error" role="alert">{state.error}</span> : null}
    </form>
  );
}
