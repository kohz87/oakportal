import { KeyValue, type KeyValuePair } from "@/components/ui";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { billingPeriodLabel } from "@/lib/labels/billing-period-label";
import { formatDayKey } from "@/lib/time/format-day-key";
import type { OccurrenceDto } from "@/server/billing/billing-types";

export interface OccurrenceSummaryProps {
  /** More lines under the six, such as the status and invoice reference in the row dialog. */
  extra?: readonly KeyValuePair[];
  row: Pick<OccurrenceDto, "companyName" | "serviceName" | "feeDescription" | "billingPeriodKey" | "expectedDate" | "amountCents" | "currency">;
}

// What a billing dialog is about: the company, service, fee line, period, expected date and amount, so near-identical rows can be told apart.
export function OccurrenceSummary({ row, extra = [] }: OccurrenceSummaryProps) {
  return (
    <KeyValue
      pairs={[
        ["Company", row.companyName],
        ["Service", row.serviceName],
        ["Fee line", row.feeDescription],
        ["Period", billingPeriodLabel(row.billingPeriodKey)],
        ["Expected", formatDayKey(row.expectedDate)],
        ["Amount", <b key="amount">{formatMoneyCents(row.amountCents, row.currency)}</b>],
        ...extra,
      ]}
    />
  );
}
