"use client";

import { Dialog } from "@/components/ui";
import { OccurrenceSummary, type OccurrenceSummaryProps } from "./OccurrenceSummary";
import { QuantityForm } from "./QuantityForm";

export interface QuantityModalProps {
  open: boolean;
  onClose: () => void;
  occurrenceId: string;
  summary: string;
  /** When given, the dialog shows the fee line, period and amount the quantity is for. */
  row?: OccurrenceSummaryProps["row"];
  currentQuantity?: string | null;
}

// The controlled dialog that enters the quantity for one tiered open occurrence; the billing row's More menu opens it.
export function QuantityModal({ open, onClose, occurrenceId, summary, row, currentQuantity }: QuantityModalProps) {
  return (
    <Dialog open={open} onClose={onClose} label="Enter quantity">
      <h2>Quantity for {summary}</h2>
      {row ? <OccurrenceSummary row={row} /> : null}
      <QuantityForm occurrenceId={occurrenceId} currentQuantity={currentQuantity} onDone={onClose} />
    </Dialog>
  );
}
