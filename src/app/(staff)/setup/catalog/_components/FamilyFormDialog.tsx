"use client";

import { useCallback, useState } from "react";
import { Button, Dialog, type IconName } from "@/components/ui";
import { FamilyForm, type FamilyEditValues } from "./FamilyForm";

export interface FamilyFormDialogProps {
  family?: FamilyEditValues;
  triggerLabel: string;
  triggerIcon?: IconName;
  primary?: boolean;
  size?: "md" | "sm";
  /** Render the trigger as plain title text instead of a button, so the family name opens the dialog. */
  asTitle?: boolean;
}

// Opens the family form as a dialog: a new family, or the family passed in.
export function FamilyFormDialog({ family, triggerLabel, triggerIcon, primary = false, size = "md", asTitle = false }: FamilyFormDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const title = family ? "Edit " + family.name : "Add service family";
  return (
    <>
      {asTitle ? (
        <button type="button" className="title-btn" onClick={() => setOpen(true)} title="Edit family">
          {triggerLabel}
        </button>
      ) : (
        <Button size={size} variant={primary ? "primary" : "default"} icon={triggerIcon} onClick={() => setOpen(true)}>
          {triggerLabel}
        </Button>
      )}
      <Dialog open={open} onClose={close} label={title}>
        <h2>{title}</h2>
        <FamilyForm family={family} onDone={close} />
      </Dialog>
    </>
  );
}
