"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { reopenOccurrenceAction } from "../actions/reopen-occurrence-action";

export interface ReopenButtonProps {
  occurrenceId: string;
}

// Puts a billed or waived occurrence back to open. A failure shows as text beside the button.
export function ReopenButton({ occurrenceId }: ReopenButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(reopenOccurrenceAction, null);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="id" value={occurrenceId} />
      <Button size="sm" type="submit" disabled={pending}>Reopen</Button>
      {state && !state.ok ? <span className="form-error" role="alert">{state.error}</span> : null}
    </form>
  );
}
