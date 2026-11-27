"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { useBillingSelection } from "../_lib/use-billing-selection";
import { BillingBulkBar } from "./BillingBulkBar";

export interface MarkBilledButtonProps {
  defaultBilledDate: string;
}

// The page head's primary button: disabled until rows are ticked, then "Mark N as billed". It opens a confirm dialog
// with the billed date and invoice reference; the service writes the audit entry.
export function MarkBilledButton({ defaultBilledDate }: MarkBilledButtonProps) {
  const { selected, clear } = useBillingSelection();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const done = useCallback(() => {
    clear();
    setOpen(false);
  }, [clear]);
  const label = selected.length > 0 ? "Mark " + selected.length + " as billed" : "Mark as billed";
  return (
    <>
      {/* A disabled button gets no hover, so the reason sits on the span around it. */}
      <span className="deferred" title={selected.length === 0 ? "Tick one or more rows below first" : undefined}>
        <Button variant="primary" icon="receipt" disabled={selected.length === 0} onClick={() => setOpen(true)}>
          {label}
        </Button>
      </span>
      <Dialog open={open} onClose={close} label="Mark as billed">
        <h2>{label}</h2>
        <BillingBulkBar ids={selected} defaultBilledDate={defaultBilledDate} onDone={done} onCancel={close} />
      </Dialog>
    </>
  );
}
