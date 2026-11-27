"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState, FormAction } from "../../_shared/action-result";

export interface PipelineActionButtonProps {
  action: FormAction;
  pipelineId: string;
  label: string;
  /** The page-head Duplicate is a normal button; the card buttons are small; "menu" is a plain row inside a .pop menu. */
  size?: "sm" | "md" | "menu";
}

// One pipeline action (Duplicate, Archive or Unarchive) as a form button. A failure shows under the button.
export function PipelineActionButton({ action, pipelineId, label, size = "sm" }: PipelineActionButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, null);
  return (
    <form action={formAction}>
      <input type="hidden" name="pipelineId" value={pipelineId} />
      {size === "menu" ? (
        <button type="submit" disabled={pending}>
          {label}
        </button>
      ) : (
        <Button type="submit" size={size} disabled={pending}>
          {label}
        </Button>
      )}
      {state && !state.ok ? <p className="form-error" role="alert">{state.error}</p> : null}
    </form>
  );
}
