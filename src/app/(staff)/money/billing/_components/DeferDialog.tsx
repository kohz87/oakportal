"use client";

import { Dialog } from "@/components/ui";
import { OccurrenceSummary, type OccurrenceSummaryProps } from "./OccurrenceSummary";
import { DeferForm } from "./DeferForm";

export interface DeferDialogProps {
  open: boolean;
  onClose: () => void;
  occurrenceId: string;
  currentDate: string;
  row: OccurrenceSummaryProps["row"];
}

// The dialog that moves the expected date of one open occurrence; the company cell's dialog opens it. It names the fee line, period and amount.
export function DeferDialog({ open, onClose, occurrenceId, currentDate, row }: DeferDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} label="Defer occurrence">
      <h2>Defer this billing line</h2>
      <OccurrenceSummary row={row} />
      <DeferForm occurrenceId={occurrenceId} currentDate={currentDate} onDone={onClose} />
    </Dialog>
  );
}
