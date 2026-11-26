"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { QuantityForm } from "./QuantityForm";

export interface QuantityDialogProps {
  occurrenceId: string;
  summary: string;
  currentQuantity?: string | null;
}

// The Enter quantity button and its dialog for one tiered open occurrence.
export function QuantityDialog({ occurrenceId, summary, currentQuantity }: QuantityDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>Enter quantity</Button>
      <Dialog open={open} onClose={close} label="Enter quantity">
        <h2>Quantity for {summary}</h2>
        <QuantityForm occurrenceId={occurrenceId} currentQuantity={currentQuantity} onDone={close} />
      </Dialog>
    </>
  );
}
