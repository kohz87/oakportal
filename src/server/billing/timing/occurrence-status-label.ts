import { OCCURRENCE_STATUS_LABELS, TIMING_STATE_LABELS } from "../billing-constants";
import type { OccurrenceDto } from "../billing-types";

// The one status wording for a billing row, used by the company Billing tab, Money > Billing and the CSV export.
// An open row shows its date slice (Upcoming, Due, Overdue); billed, waived and cancelled rows show their status.
export function occurrenceStatusLabel(row: Pick<OccurrenceDto, "status" | "timingState">): string {
  if (row.status === "OPEN" && row.timingState) return TIMING_STATE_LABELS[row.timingState];
  return OCCURRENCE_STATUS_LABELS[row.status];
}
