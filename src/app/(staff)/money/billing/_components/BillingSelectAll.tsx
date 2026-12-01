"use client";

import type { BillingRowView } from "../_lib/to-billing-row-view";
import { useBillingSelection } from "../_lib/use-billing-selection";
import { BILLING_BULK_LIMIT } from "@/server/billing/billing-limits";

export interface BillingSelectAllProps {
  rows: readonly BillingRowView[];
}

// One box that ticks every open line on this page (up to the bulk limit), or clears them. It stays out of the way when no row on the page is open.
export function BillingSelectAll({ rows }: BillingSelectAllProps) {
  const { selected, setAll } = useBillingSelection();
  const openIds = rows.filter((row) => row.status === "OPEN").map((row) => row.id).slice(0, BILLING_BULK_LIMIT);
  if (openIds.length === 0) return null;
  const ticked = openIds.filter((id) => selected.includes(id)).length;
  const all = ticked === openIds.length;
  return (
    <label className="select-all">
      <input
        type="checkbox"
        checked={all}
        ref={(box) => {
          if (box) box.indeterminate = ticked > 0 && !all;
        }}
        onChange={() => setAll(all ? [] : openIds)}
      />
      <span>{all ? "All " + openIds.length + " open lines on this page are ticked" : "Tick all " + openIds.length + " open lines on this page"}</span>
    </label>
  );
}
