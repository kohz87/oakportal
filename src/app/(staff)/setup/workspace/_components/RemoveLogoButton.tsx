"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { removeWorkspaceLogoAction } from "../actions/remove-workspace-logo-action";

export interface RemoveLogoButtonProps {
  disabled: boolean;
}

// Clears the logo. It is its own form, so it does not submit the name and file fields.
export function RemoveLogoButton({ disabled }: RemoveLogoButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(removeWorkspaceLogoAction, null);
  return (
    <form action={formAction} className="acts">
      <Button type="submit" disabled={disabled || pending}>
        Remove logo
      </Button>
      {state && !state.ok ? <span className="form-error" role="alert">{state.error}</span> : null}
    </form>
  );
}
