"use client";

import { useCallback, useRef, useState } from "react";
import { Button, Icon } from "@/components/ui";
import { useDismiss } from "@/components/shell/useDismiss";
import type { BillingRowView } from "../_lib/to-billing-row-view";
import { DeferDialog } from "./DeferDialog";
import { QuantityModal } from "./QuantityModal";
import { ReopenButton } from "./ReopenButton";
import { WaiveDialog } from "./WaiveDialog";

type Dialogs = "waive" | "defer" | "quantity" | null;

export interface BillingRowActionsProps {
  row: BillingRowView;
}

// One Waive button per open row (as in the mockup); Defer, Enter quantity and Reopen sit in the row's More menu so
// rows stay one line high.
export function BillingRowActions({ row }: BillingRowActionsProps) {
  const [dialog, setDialog] = useState<Dialogs>(null);
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setMenu(false), []);
  const closeDialog = useCallback(() => setDialog(null), []);
  useDismiss(ref, menu, closeMenu);
  const isOpen = row.status === "OPEN";
  const pick = (next: Dialogs) => {
    setMenu(false);
    setDialog(next);
  };
  return (
    <span className="acts row-acts">
      {isOpen ? <Button size="sm" onClick={() => setDialog("waive")}>Waive</Button> : null}
      <span className="colsel" ref={ref}>
        <Button size="sm" aria-label={"More actions for " + row.companyName} aria-expanded={menu} onClick={() => setMenu((value) => !value)}>
          <Icon name="more" size={16} />
        </Button>
        {menu ? (
          <div className="pop">
            {isOpen ? <button type="button" onClick={() => pick("defer")}>Defer</button> : null}
            {isOpen && row.isTiered ? <button type="button" onClick={() => pick("quantity")}>Enter quantity</button> : null}
            {!isOpen ? <ReopenButton occurrenceId={row.id} /> : null}
          </div>
        ) : null}
      </span>
      <WaiveDialog open={dialog === "waive"} onClose={closeDialog} occurrenceId={row.id} summary={row.companyName} />
      <DeferDialog open={dialog === "defer"} onClose={closeDialog} occurrenceId={row.id} currentDate={row.expectedDate} summary={row.companyName} />
      <QuantityModal open={dialog === "quantity"} onClose={closeDialog} occurrenceId={row.id} summary={row.companyName} currentQuantity={row.quantity} />
    </span>
  );
}
