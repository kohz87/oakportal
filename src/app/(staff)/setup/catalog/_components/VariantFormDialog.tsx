"use client";

import { useCallback, useState } from "react";
import { Button, Dialog, type IconName } from "@/components/ui";
import { VariantForm, type VariantEditValues } from "./VariantForm";

export interface VariantFormDialogProps {
  familyId: string;
  variant?: VariantEditValues;
  triggerLabel: string;
  triggerIcon?: IconName;
  size?: "md" | "sm";
}

// Opens the variant form as a dialog: a new variant under the family, or the variant passed in.
export function VariantFormDialog({ familyId, variant, triggerLabel, triggerIcon, size = "md" }: VariantFormDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const title = variant ? "Edit " + variant.name : "Add variant";
  return (
    <>
      <Button size={size} icon={triggerIcon} onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <Dialog open={open} onClose={close} label={title}>
        <h2>{title}</h2>
        <VariantForm familyId={familyId} variant={variant} onDone={close} />
      </Dialog>
    </>
  );
}
