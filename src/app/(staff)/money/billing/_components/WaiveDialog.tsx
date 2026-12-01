"use client";

import { Dialog } from "@/components/ui";
import { OccurrenceSummary, type OccurrenceSummaryProps } from "./OccurrenceSummary";
import { WaiveForm } from "./WaiveForm";

export interface WaiveDialogProps {
  open: boolean;
  onClose: () => void;
  occurrenceId: string;
  row: OccurrenceSummaryProps["row"];
}

// The dialog that waives one open occurrence; the row's Waive button opens it. It names the fee line, period and amount being waived.
export function WaiveDialog({ open, onClose, occurrenceId, row }: WaiveDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} label="Waive occurrence">
      <h2>Waive this billing line</h2>
      <OccurrenceSummary row={row} />
      <WaiveForm occurrenceId={occurrenceId} onDone={onClose} />
    </Dialog>
  );
}
