"use client";

import { Dialog } from "@/components/ui";
import { DeferForm } from "./DeferForm";

export interface DeferDialogProps {
  open: boolean;
  onClose: () => void;
  occurrenceId: string;
  currentDate: string;
  summary: string;
}

// The dialog that moves the expected date of one open occurrence; the row's More menu opens it.
export function DeferDialog({ open, onClose, occurrenceId, currentDate, summary }: DeferDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} label="Defer occurrence">
      <h2>Defer {summary}</h2>
      <DeferForm occurrenceId={occurrenceId} currentDate={currentDate} onDone={onClose} />
    </Dialog>
  );
}
