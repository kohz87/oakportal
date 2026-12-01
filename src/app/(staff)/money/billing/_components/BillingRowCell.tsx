"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Button, Dialog, type KeyValuePair } from "@/components/ui";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { formatDayKey } from "@/lib/time/format-day-key";
import { canReopen } from "../_lib/can-reopen";
import type { BillingRowView } from "../_lib/to-billing-row-view";
import { DeferDialog } from "./DeferDialog";
import { OccurrenceSummary } from "./OccurrenceSummary";
import { QuantityModal } from "./QuantityModal";
import { ReopenButton } from "./ReopenButton";

type Panel = "menu" | "defer" | "quantity" | null;

export interface BillingRowCellProps {
  row: BillingRowView;
}

// The company cell: its name opens a dialog with the line's details (fee line, period, amount, status, invoice reference) and
// the row's other actions (Defer, Enter quantity, Reopen), so the table row itself keeps the mockup's look (Waive only).
export function BillingRowCell({ row }: BillingRowCellProps) {
  const [panel, setPanel] = useState<Panel>(null);
  const close = useCallback(() => setPanel(null), []);
  const isOpen = row.status === "OPEN";
  const short = shortCompanyName(row.companyName);
  const extra: KeyValuePair[] = [
    ["Status", row.statusLabel],
    ...(row.billedDate ? [["Billed on", formatDayKey(row.billedDate)] as KeyValuePair] : []),
    ...(row.externalReference ? [["Invoice reference", row.externalReference] as KeyValuePair] : []),
    ...(row.waiverReason ? [["Reason waived", row.waiverReason] as KeyValuePair] : []),
    ...(row.dateOverridden ? [["Date moved from", formatDayKey(row.calculatedDate)] as KeyValuePair] : []),
    ...(row.dateOverrideReason ? [["Reason for the new date", row.dateOverrideReason] as KeyValuePair] : []),
  ];
  return (
    <>
      <button type="button" className="cell-link" aria-haspopup="dialog" onClick={() => setPanel("menu")}>
        <b>{short}</b>
      </button>
      <Dialog open={panel === "menu"} onClose={close} label="Billing line details" hideClose keepWhenTyped>
        <h2>{short}</h2>
        <OccurrenceSummary row={row} extra={extra} />
        <p className="foot-note">
          <Link href={"/companies/" + row.companyId + "?tab=billing"}>Open the company&apos;s billing</Link>
          {" · "}
          <Link href={"/companies/" + row.companyId + "?tab=services"}>Open its services</Link>
        </p>
        <div className="acts">
          {isOpen ? <Button size="sm" onClick={() => setPanel("defer")}>Defer</Button> : null}
          {isOpen && row.isTiered ? <Button size="sm" onClick={() => setPanel("quantity")}>Enter quantity</Button> : null}
          {canReopen(row.status) ? <ReopenButton occurrenceId={row.id} /> : null}
          <Button size="sm" onClick={close}>Close</Button>
        </div>
      </Dialog>
      <DeferDialog open={panel === "defer"} onClose={close} occurrenceId={row.id} currentDate={row.expectedDate} row={row} />
      <QuantityModal open={panel === "quantity"} onClose={close} occurrenceId={row.id} summary={row.companyName} row={row} currentQuantity={row.quantity} />
    </>
  );
}
