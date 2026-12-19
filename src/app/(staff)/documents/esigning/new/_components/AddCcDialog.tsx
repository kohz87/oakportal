"use client";

import type { WizardCopyRecipient } from "../_lib/wizard-types";
import { AddCcBody } from "./AddCcBody";

export interface AddCcDialogProps {
  open: boolean;
  copyTo: WizardCopyRecipient[];
  canSetAlwaysCc: boolean;
  /** A save of the Always CC list is running. */
  saving: boolean;
  /** Done: everyone picked in the dialog, and whether they go on the Always CC list. The dialog closes when it settles. */
  onDone: (people: { name: string; email: string }[], always: boolean) => Promise<void>;
  onClose: () => void;
}

// The dialog that adds people to CC from Contacts or by typed email. It is mounted only while open, so each opening starts with empty boxes.
export function AddCcDialog({ open, copyTo, canSetAlwaysCc, saving, onDone, onClose }: AddCcDialogProps) {
  if (!open) return null;
  return <AddCcBody copyTo={copyTo} canSetAlwaysCc={canSetAlwaysCc} saving={saving} onDone={onDone} onClose={onClose} />;
}
