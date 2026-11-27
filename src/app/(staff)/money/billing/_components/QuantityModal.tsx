"use client";

import { Dialog } from "@/components/ui";
import { QuantityForm } from "./QuantityForm";

export interface QuantityModalProps {
  open: boolean;
  onClose: () => void;
  occurrenceId: string;
  summary: string;
  currentQuantity?: string | null;
}

// The controlled dialog that enters the quantity for one tiered open occurrence; the billing row's More menu opens it.
export function QuantityModal({ open, onClose, occurrenceId, summary, currentQuantity }: QuantityModalProps) {
  return (
    <Dialog open={open} onClose={onClose} label="Enter quantity">
      <h2>Quantity for {summary}</h2>
      <QuantityForm occurrenceId={occurrenceId} currentQuantity={currentQuantity} onDone={onClose} />
    </Dialog>
  );
}
