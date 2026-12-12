"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { billingBulkRows } from "../_lib/billing-bulk-rows";
import { useBillingSelection } from "../_lib/use-billing-selection";
import { BillingBulkBar } from "./BillingBulkBar";

export interface MarkBilledButtonProps {
  defaultBilledDate: string;
  /** The rows on the page. Only ticked rows that are on it and still open are marked. */
  rows: readonly OccurrenceDto[];
  /** Another tab has open lines, so pointing to the Open tab helps. */
  openElsewhere?: boolean;
}

// The page head's primary button: disabled until rows are ticked, then "Mark N as billed". It opens a confirm dialog
// with the billed date and invoice reference; the service writes the audit entry. The count, the list and what is posted are the same lines.
export function MarkBilledButton({ defaultBilledDate, rows, openElsewhere = false }: MarkBilledButtonProps) {
  const { selected, setAll, clear } = useBillingSelection();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const done = useCallback(() => {
    clear();
    setOpen(false);
  }, [clear]);
  const listed = billingBulkRows(rows, selected);
  // When the rows change under the ticks (a refresh after a waive), ticks that no longer count are dropped.
  useEffect(() => {
    if (listed.length !== selected.length) setAll(listed.map((row) => row.id));
  }, [listed.length, selected.length, setAll, listed]);
  const label = listed.length > 0 ? "Mark " + listed.length + " as billed" : "Mark as billed";
  return (
    <>
      <Button variant="primary" icon="receipt" reason={listed.length === 0 ? (rows.some((row) => row.status === "OPEN") ? "Tick one or more open lines below first" : "No open lines here to mark." + (openElsewhere ? " Choose the Open tab." : "")) : undefined} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onClose={close} label="Mark as billed">
        <h2>{label}</h2>
        <BillingBulkBar rows={listed} defaultBilledDate={defaultBilledDate} onDone={done} onCancel={close} />
      </Dialog>
    </>
  );
}
