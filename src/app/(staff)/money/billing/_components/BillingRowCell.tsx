"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { BillingRowView } from "../_lib/to-billing-row-view";
import { DeferDialog } from "./DeferDialog";
import { QuantityModal } from "./QuantityModal";
import { ReopenButton } from "./ReopenButton";

type Panel = "menu" | "defer" | "quantity" | null;

export interface BillingRowCellProps {
  row: BillingRowView;
}

// The company cell: its name opens a small dialog with the row's other actions (Defer, Enter quantity, Reopen), so the
// table row itself keeps the mockup's look (Waive only).
export function BillingRowCell({ row }: BillingRowCellProps) {
  const [panel, setPanel] = useState<Panel>(null);
  const close = useCallback(() => setPanel(null), []);
  const isOpen = row.status === "OPEN";
  const short = shortCompanyName(row.companyName);
  return (
    <>
      <button type="button" className="cell-link" aria-haspopup="dialog" onClick={() => setPanel("menu")}>
        <b>{short}</b>
      </button>
      <Dialog open={panel === "menu"} onClose={close} label="Occurrence actions" hideClose keepWhenTyped>
        <h2>{short}</h2>
        <p className="mut">{row.feeDescription}</p>
        <div className="acts">
          {isOpen ? <Button size="sm" onClick={() => setPanel("defer")}>Defer</Button> : null}
          {isOpen && row.isTiered ? <Button size="sm" onClick={() => setPanel("quantity")}>Enter quantity</Button> : null}
          {!isOpen ? <ReopenButton occurrenceId={row.id} /> : null}
          <Button size="sm" onClick={close}>Close</Button>
        </div>
      </Dialog>
      <DeferDialog open={panel === "defer"} onClose={close} occurrenceId={row.id} currentDate={row.expectedDate} summary={row.companyName} />
      <QuantityModal open={panel === "quantity"} onClose={close} occurrenceId={row.id} summary={row.companyName} currentQuantity={row.quantity} />
    </>
  );
}
