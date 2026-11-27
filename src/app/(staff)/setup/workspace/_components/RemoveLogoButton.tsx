"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { removeWorkspaceLogoAction } from "../actions/remove-workspace-logo-action";

export interface RemoveLogoButtonProps {
  disabled: boolean;
}

// Sits in the settings form's button row. Its formAction clears the logo without saving the other fields.
export function RemoveLogoButton({ disabled }: RemoveLogoButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(removeWorkspaceLogoAction, null);
  return (
    <>
      <Button type="submit" formAction={formAction} formNoValidate disabled={disabled || pending}>
        Remove logo
      </Button>
      {state && !state.ok ? (
        <span className="form-error" role="alert">
          {state.error}
        </span>
      ) : null}
    </>
  );
}
