"use client";

import { ConfirmActionButton, type ConfirmActionButtonProps } from "../../../_shared/ConfirmActionButton";
import type { ActionResult, ActionState } from "../../../_shared/action-result";

export type ArchiveAction = (previous: ActionState, formData: FormData) => Promise<ActionResult>;

export interface ArchiveButtonProps {
  action: ArchiveAction;
  name: string;
  value: string;
  label: string;
  variant?: ConfirmActionButtonProps["variant"];
  /** The family or variant's name, for the dialog's title. */
  itemName: string;
  /** What happens, in plain words: the dialog's body. */
  confirmText: string;
}

// Archive control: asks first (in a dialog), then runs the archive action and shows its failure (for example "archive the variants first").
export function ArchiveButton({ action, name, value, label, variant = "ghost", itemName, confirmText }: ArchiveButtonProps) {
  return (
    <ConfirmActionButton label={label} variant={variant} size="sm" action={action} fields={{ [name]: value }} title={label + " \"" + itemName + "\"?"} confirmLabel={label}>
      <p>{confirmText}</p>
    </ConfirmActionButton>
  );
}
