import { Pill } from "@/components/ui";
import type { NextBilling } from "@/server/client-services/pick-next-billing";
import { formatDayKey } from "../../money/billing/_lib/format-day-key";

export interface RosterBillingCellProps {
  billing: NextBilling | null;
}

// The Billing cell: the next open billing date and whether it is overdue; a dash when nothing is waiting to be billed.
export function RosterBillingCell({ billing }: RosterBillingCellProps) {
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
