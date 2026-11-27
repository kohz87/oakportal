import { Pill } from "@/components/ui";
import type { BillingSchedule } from "@/server/client-services/billing-schedule";

export interface RosterBillingCellProps {
  schedule: BillingSchedule;
  /** An ended service bills nothing more: the cell reads "Ended" (mockup). */
  ended?: boolean;
}

// The Billing cell (mockup): "Scheduled" when the service has a billing schedule, a red "No schedule" pill when it has
// none, and "Ended" for an ended service. A service marked as not billed reads "Not required".
export function RosterBillingCell({ schedule, ended = false }: RosterBillingCellProps) {
  if (ended) return <span>Ended</span>;
  if (schedule === "SCHEDULED") return <span>Scheduled</span>;
  if (schedule === "NOT_REQUIRED") return <span>Not required</span>;
  return <Pill tone="red">No schedule</Pill>;
}
