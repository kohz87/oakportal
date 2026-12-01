import { TIMING_LABELS } from "@/server/billing/billing-constants";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { occurrenceStatusLabel } from "@/server/billing/timing/occurrence-status-label";

// What a billing row sorts on under a column key: the words the table shows, dates as day keys (they order correctly as text), the amount in cents.
export function billingSortValue(row: OccurrenceDto, key: string): unknown {
  switch (key) {
    case "timingLabel":
      return TIMING_LABELS[row.timing];
    case "periodLabel":
      return row.billingPeriodKey;
    case "expectedLabel":
      return row.expectedDate;
    case "amountLabel":
      return row.amountCents;
    case "statusLabel":
      return occurrenceStatusLabel(row);
    case "billedLabel":
      return row.billedDate;
    default:
      return (row as Record<string, unknown>)[key];
  }
}
