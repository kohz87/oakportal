"use client";

import { Dialog } from "@/components/ui";
import { WaiveForm } from "./WaiveForm";

export interface WaiveDialogProps {
  open: boolean;
  onClose: () => void;
  occurrenceId: string;
  summary: string;
}

// The dialog that waives one open occurrence; the row's Waive button opens it.
export function WaiveDialog({ open, onClose, occurrenceId, summary }: WaiveDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} label="Waive occurrence">
      <h2>Waive {summary}</h2>
      <WaiveForm occurrenceId={occurrenceId} onDone={onClose} />
    </Dialog>
  );
}
