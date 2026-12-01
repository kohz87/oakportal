import type { PillTone } from "@/components/ui";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { TIMING_LABELS } from "@/server/billing/billing-constants";
import { occurrenceStatusLabel } from "@/server/billing/timing/occurrence-status-label";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { billingPeriodLabel } from "@/lib/labels/billing-period-label";
import { formatDayKey } from "@/lib/time/format-day-key";

export type BillingRowView = OccurrenceDto & {
  // A placeholder column key for the selection checkbox.
  select: string;
  expectedLabel: string;
  amountLabel: string;
  statusLabel: string;
  statusTone: PillTone;
  timingLabel: string;
  billedLabel: string;
  periodLabel: string;
};

const STATUS_TONE: Record<OccurrenceDto["status"], PillTone> = {
  OPEN: "blue",
  BILLED: "green",
  WAIVED: "grey",
  CANCELLED: "grey",
};

// For an open row the status pill carries the timing (the mockup's one pill per row): Upcoming blue, Due amber, Overdue red.
// The wording comes from occurrenceStatusLabel, shared with the CSV.
const STATE_TONE: Record<NonNullable<OccurrenceDto["timingState"]>, PillTone> = {
  UPCOMING: "blue",
  DUE: "amber",
  OVERDUE: "red",
};

// One billing row as the table shows it: formatted money and dates, and one status pill.
export function toBillingRowView(row: OccurrenceDto): BillingRowView {
  const tone = row.status === "OPEN" && row.timingState ? STATE_TONE[row.timingState] : null;
  return {
    ...row,
    select: "",
    expectedLabel: formatDayKey(row.expectedDate),
    amountLabel: formatMoneyCents(row.amountCents, row.currency),
    statusLabel: occurrenceStatusLabel(row),
    statusTone: tone ?? STATUS_TONE[row.status],
    timingLabel: TIMING_LABELS[row.timing],
    billedLabel: formatDayKey(row.billedDate),
    periodLabel: billingPeriodLabel(row.billingPeriodKey),
  };
}
