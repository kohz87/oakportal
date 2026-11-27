import { Card, EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import { periodLabel } from "../../deadlines/_lib/period-label";
import type { ServiceCycleGroup } from "../_lib/group-service-cycles";

// One line per cycle period: how many deadlines it holds and how many are still open.
export function ServiceCycles({ cycles }: { cycles: ServiceCycleGroup[] }) {
  return (
    <Card title="Cycles" subtitle="Each period and its deadlines">
      {cycles.length === 0 ? (
        <EmptyState title="No cycles yet" description="Cycles appear once the service's deadlines are generated." />
      ) : (
        <div className="list">
          {cycles.map((cycle) => (
            <div key={cycle.periodKey} className="stack pad-x">
              <b>{periodLabel(cycle.periodKey, null, null)}</b>
              <span className="mut">
                {cycle.open} open, {cycle.total} in total, first due {formatDate(new Date(cycle.firstDue + "T00:00:00.000Z"))}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
