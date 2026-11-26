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
}

// Opens the family form as a dialog: a new family, or the family passed in.
export function FamilyFormDialog({ family, triggerLabel, triggerIcon, primary = false, size = "md" }: FamilyFormDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const title = family ? "Edit " + family.name : "Add service family";
  return (
    <>
      <Button size={size} variant={primary ? "primary" : "default"} icon={triggerIcon} onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <Dialog open={open} onClose={close} label={title}>
        <h2>{title}</h2>
        <FamilyForm family={family} onDone={close} />
      </Dialog>
    </>
  );
}
