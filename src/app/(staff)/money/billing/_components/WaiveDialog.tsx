"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { WaiveForm } from "./WaiveForm";

export interface WaiveDialogProps {
  occurrenceId: string;
  summary: string;
}

// The Waive button and its dialog for one open occurrence.
export function WaiveDialog({ occurrenceId, summary }: WaiveDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>Waive</Button>
      <Dialog open={open} onClose={close} label="Waive occurrence">
        <h2>Waive {summary}</h2>
        <WaiveForm occurrenceId={occurrenceId} onDone={close} />
      </Dialog>
    </>
  );
}
