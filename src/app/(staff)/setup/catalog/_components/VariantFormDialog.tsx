"use client";

import { useCallback, useState, type ReactNode } from "react";
import { Button, Dialog, type IconName } from "@/components/ui";
import { VariantForm, type VariantEditValues } from "./VariantForm";

export interface VariantFormDialogProps {
  familyId: string;
  variant?: VariantEditValues;
  scopeOptions?: { value: string; label: string }[];
  triggerLabel: string;
  triggerIcon?: IconName;
  size?: "md" | "sm";
  /** More actions for an existing variant (rules, fee, archive), shown under the form inside the Edit dialog. */
  extras?: ReactNode;
}

// Opens the variant form as a dialog: a new variant under the family, or the variant passed in.
export function VariantFormDialog({ familyId, variant, scopeOptions, triggerLabel, triggerIcon, size = "md", extras }: VariantFormDialogProps) {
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
        {variant && extras ? <div className="acts">{extras}</div> : null}
        <VariantForm familyId={familyId} variant={variant} scopeOptions={scopeOptions} onDone={close} />
      </Dialog>
    </>
  );
}
