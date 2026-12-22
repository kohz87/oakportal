"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { RemoveDirectorFeesForm } from "./RemoveDirectorFeesForm";

export interface RemoveDirectorFeesButtonProps {
  companyId: string;
  feesId: string;
  /** The year end in words. */
  yearText: string;
}

// "Remove" on a year's row; asks before removing it.
export function RemoveDirectorFeesButton({ companyId, feesId, yearText }: RemoveDirectorFeesButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)} aria-label={"Remove the directors' fees for " + yearText}>
        Remove
      </Button>
      <Dialog open={open} onClose={close} label="Remove directors' fees">
        <h2>{"Remove directors' fees"}</h2>
        <RemoveDirectorFeesForm companyId={companyId} feesId={feesId} yearText={yearText} onDone={close} />
      </Dialog>
    </>
  );
}
