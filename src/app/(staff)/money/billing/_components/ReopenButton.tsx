"use client";

import { useActionState } from "react";
import type { ActionState } from "../../../_shared/action-result";
import { reopenOccurrenceAction } from "../actions/reopen-occurrence-action";

export interface ReopenButtonProps {
  occurrenceId: string;
}

// A More-menu item that puts a billed or waived occurrence back to open. A failure shows as text under it.
export function ReopenButton({ occurrenceId }: ReopenButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(reopenOccurrenceAction, null);
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={occurrenceId} />
      <button type="submit" disabled={pending}>Reopen</button>
      {state && !state.ok ? <span className="form-error" role="alert">{state.error}</span> : null}
    </form>
  );
}
