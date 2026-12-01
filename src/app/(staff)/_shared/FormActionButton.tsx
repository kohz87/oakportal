"use client";

import { useContext, useState, useTransition } from "react";
import { Button, type ButtonProps } from "@/components/ui";
import { ToastContext } from "@/components/ui/ToastContext";
import type { IconName } from "@/components/ui";
import type { ActionResult, ActionState } from "./action-result";

export interface FormActionButtonProps {
  label: string;
  action: (state: ActionState, formData: FormData) => Promise<ActionResult>;
  fields: Record<string, string>;
  variant?: ButtonProps["variant"];
  icon?: IconName;
  /** What the toast says once the action has worked ("Task paused"). Left out, the page simply refreshes. */
  doneText?: string;
}

// A button that runs a server action with fixed fields and shows its error. Success refreshes the page through revalidatePath.
export function FormActionButton({ label, action, fields, variant, icon, doneText }: FormActionButtonProps) {
  const toasts = useContext(ToastContext);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run() {
    const formData = new FormData();
    for (const [name, value] of Object.entries(fields)) formData.set(name, value);
    start(async () => {
      const result = await action(null, formData);
      setError(result.ok ? null : result.error);
      if (result.ok && doneText) toasts?.toast(doneText);
    });
  }

  return (
    <>
      <Button variant={variant} icon={icon} disabled={pending} onClick={run}>
        {label}
      </Button>
      {error ? <p role="alert" className="form-error full">{error}</p> : null}
    </>
  );
}
