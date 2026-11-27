"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui";
import type { BillingRowView } from "../_lib/to-billing-row-view";
import { WaiveDialog } from "./WaiveDialog";

export interface BillingRowActionsProps {
  row: BillingRowView;
}

// The row's last cell, as in the mockup: Waive on open rows, empty on billed and waived rows. Defer, Enter quantity
// and Reopen live in the company cell's dialog (BillingRowCell).
export function BillingRowActions({ row }: BillingRowActionsProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  if (row.status !== "OPEN") return null;
  return (
    <span className="acts row-acts">
      <Button size="sm" onClick={() => setOpen(true)}>Waive</Button>
      <WaiveDialog open={open} onClose={close} occurrenceId={row.id} summary={row.companyName} />
    </span>
  );
}
