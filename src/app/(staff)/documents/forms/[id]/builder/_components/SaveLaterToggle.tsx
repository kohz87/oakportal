"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/ui";
import { actionFailureText } from "@/app/(staff)/_shared/action-failure-text";
import { setFormSaveLaterAction } from "../actions/set-form-save-later-action";

export interface SaveLaterToggleProps {
  formId: string;
  initial: boolean;
  disabled?: boolean;
}

// The switch for "Clients can save and come back". It saves as soon as it is flipped, says so, and flips back if the save fails.
export function SaveLaterToggle({ formId, initial, disabled = false }: SaveLaterToggleProps) {
  const { toast } = useToast();
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <input
      type="checkbox"
      role="switch"
      aria-label="Clients can save and come back"
      checked={on}
      disabled={disabled || pending}
      onChange={(event) => {
        const next = event.target.checked;
        setOn(next);
        start(async () => {
          const result = await setFormSaveLaterAction(formId, next);
          if (result.ok) toast(next ? "Clients can now save and come back" : "Clients can no longer save and come back");
          else {
            setOn(!next);
            toast(actionFailureText(result) ?? result.error);
          }
        });
      }}
    />
  );
}
