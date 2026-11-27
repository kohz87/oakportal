import { Pill } from "@/components/ui";
import type { NextBilling } from "@/server/client-services/pick-next-billing";
import { formatDayKey } from "../../money/billing/_lib/format-day-key";

export interface RosterBillingCellProps {
  billing: NextBilling | null;
  /** An ended service bills nothing more: the cell reads "Ended" (mockup). */
  ended?: boolean;
}

// The Billing cell: the next open billing date and whether it is overdue; "Ended" for an ended service, and a muted note when nothing is waiting to be billed.
export function RosterBillingCell({ billing, ended = false }: RosterBillingCellProps) {
  if (ended) return <span className="mut">Ended</span>;
  if (!billing) return <span className="mut">Nothing open</span>;
  return (
    <span className="stack">
      <span>{formatDayKey(billing.dayKey)}</span>
      <span>
        <Pill tone={billing.status === "OVERDUE" ? "red" : "amber"}>{billing.status === "OVERDUE" ? "Overdue" : "Open"}</Pill>
      </span>
    </span>
  );
}
