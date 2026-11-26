"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { RemoveFeeLineForm } from "./RemoveFeeLineForm";

export interface RemoveFeeLineDialogProps {
  companyId: string;
  lineId: string;
  description: string;
}

// The Remove button and its dialog for one fee line.
export function RemoveFeeLineDialog({ companyId, lineId, description }: RemoveFeeLineDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" variant="danger" onClick={() => setOpen(true)}>
        Remove
      </Button>
      <Dialog open={open} onClose={close} label="Remove fee">
        <h2>Remove {description}</h2>
        <RemoveFeeLineForm companyId={companyId} lineId={lineId} onDone={close} />
      </Dialog>
    </>
  );
}
