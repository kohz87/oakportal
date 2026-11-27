"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui";
import { QuantityModal } from "./QuantityModal";

export interface QuantityDialogProps {
  occurrenceId: string;
  summary: string;
  currentQuantity?: string | null;
}

// The Enter quantity button and its dialog for one tiered open occurrence (used on the company's billing tab).
export function QuantityDialog({ occurrenceId, summary, currentQuantity }: QuantityDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>Enter quantity</Button>
      <QuantityModal open={open} onClose={close} occurrenceId={occurrenceId} summary={summary} currentQuantity={currentQuantity} />
    </>
  );
}
