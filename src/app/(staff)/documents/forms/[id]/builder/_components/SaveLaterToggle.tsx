"use client";

import { useState, useTransition } from "react";
import { TogglePill, useToast } from "@/components/ui";
import { actionFailureText } from "@/app/(staff)/_shared/action-failure-text";
import { saveFormSettingsAction } from "../../actions/save-form-settings-action";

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
    <TogglePill
      hideLabel
      label="Clients can save and come back"
      checked={on}
      disabled={disabled || pending}
      onChange={(next) => {
        setOn(next);
        start(async () => {
          const result = await saveFormSettingsAction({ formId, patch: { saveAndContinue: next } });
          if (result?.ok) toast(next ? "Clients can now save and come back" : "Clients can no longer save and come back");
          else {
            setOn(!next);
            toast(actionFailureText(result) ?? "Could not save. Try again.");
          }
        });
      }}
    />
  );
}
