"use client";

import { useCallback, useState } from "react";
import { Button, Dialog, type IconName } from "@/components/ui";
import { SsicForm, type SsicFormValues } from "./SsicForm";

export interface SsicFormDialogProps {
  ssic?: SsicFormValues;
  triggerLabel: string;
  triggerIcon?: IconName;
  primary?: boolean;
}

// Opens the SSIC code form as a dialog: a new code, or the code passed in.
export function SsicFormDialog({ ssic, triggerLabel, triggerIcon, primary = false }: SsicFormDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const title = ssic ? "Edit SSIC code " + ssic.code : "Add SSIC code";
  return (
    <>
      <Button size={ssic ? "sm" : "md"} variant={primary ? "primary" : "default"} icon={triggerIcon} onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <Dialog open={open} onClose={close} label={title}>
        <h2>{title}</h2>
        <SsicForm ssic={ssic} onDone={close} />
      </Dialog>
    </>
  );
}
