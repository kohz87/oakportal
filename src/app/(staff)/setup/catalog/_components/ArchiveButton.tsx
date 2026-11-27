"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionResult, ActionState } from "../../../_shared/action-result";

export type ArchiveAction = (previous: ActionState, formData: FormData) => Promise<ActionResult>;

export interface ArchiveButtonProps {
  action: ArchiveAction;
  name: string;
  value: string;
  label: string;
  confirmText: string;
}

const IDLE: ActionResult = { ok: false, error: "", fieldErrors: {} };

// Archive control: asks first, then runs the archive action and shows its failure (for example "archive the variants first").
export function ArchiveButton({ action, name, value, label, confirmText }: ArchiveButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>((previous, formData) => {
    if (!window.confirm(confirmText)) return Promise.resolve(previous ?? IDLE);
    return action(previous, formData);
  }, null);
  return (
    <form action={formAction} className="svc-inline">
      <input type="hidden" name={name} value={value} />
      <Button type="submit" size="sm" disabled={pending}>
        {label}
      </Button>
      {state && !state.ok && state.error ? <span className="form-error" role="alert">{state.error}</span> : null}
    </form>
  );
}
