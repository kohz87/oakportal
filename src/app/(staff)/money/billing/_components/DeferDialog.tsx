"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { DeferForm } from "./DeferForm";

export interface DeferDialogProps {
  occurrenceId: string;
  currentDate: string;
  summary: string;
}

// The Defer button and its dialog for one open occurrence.
export function DeferDialog({ occurrenceId, currentDate, summary }: DeferDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>Defer</Button>
      <Dialog open={open} onClose={close} label="Defer occurrence">
        <h2>Defer {summary}</h2>
        <DeferForm occurrenceId={occurrenceId} currentDate={currentDate} onDone={close} />
      </Dialog>
    </>
  );
}
