import { shortCompanyName } from "@/lib/labels/short-company-name";
import { billingPeriodLabel } from "@/lib/labels/billing-period-label";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { billingTotalsText } from "../_lib/billing-totals-text";

export interface BillingBulkListProps {
  rows: readonly OccurrenceDto[];
}

// The lines about to be marked as billed (company, fee line, period, amount), with their total under the list.
export function BillingBulkList({ rows }: BillingBulkListProps) {
  return (
    <>
      <ul className="bulk-list" aria-label="Lines to mark as billed">
        {rows.map((row) => (
          <li key={row.id}>
            <span className="a">
              <b>{shortCompanyName(row.companyName)}</b> · {row.feeDescription} · {billingPeriodLabel(row.billingPeriodKey)}
            </span>
            <span>{formatMoneyCents(row.amountCents, row.currency)}</span>
          </li>
        ))}
      </ul>
      <p className="bulk-total">
        <span>Total</span>
        <span>{billingTotalsText(rows)}</span>
      </p>
    </>
  );
}
