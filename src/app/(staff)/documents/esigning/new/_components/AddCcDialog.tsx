"use client";

import type { WizardCopyRecipient } from "../_lib/wizard-types";
import { AddCcBody } from "./AddCcBody";

export interface AddCcDialogProps {
  open: boolean;
  copyTo: WizardCopyRecipient[];
  canSetAlwaysCc: boolean;
  /** A save of the Always CC list is running. */
  saving: boolean;
  /** Why the last Always CC save was refused; null when it was not. */
  error: string | null;
  onAdd: (person: { name: string; email: string }, always: boolean) => void;
  onClose: () => void;
}

// The dialog that adds people to CC from Contacts or by typed email. It is mounted only while open, so each opening starts with empty boxes.
export function AddCcDialog({ open, copyTo, canSetAlwaysCc, saving, error, onAdd, onClose }: AddCcDialogProps) {
  if (!open) return null;
  return <AddCcBody copyTo={copyTo} canSetAlwaysCc={canSetAlwaysCc} saving={saving} error={error} onAdd={onAdd} onClose={onClose} />;
}
