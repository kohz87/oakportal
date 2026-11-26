import { Card, EmptyState, ProgressBar } from "@/components/ui";
import type { getDeadlineWorkload } from "@/server/deadlines/get-deadline-workload";
import { formatDate } from "@/lib/time/format";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

type WorkloadData = Awaited<ReturnType<typeof getDeadlineWorkload>>;

// Open deadlines per owner. Owner here is the monitoring owner, or the client's owner when none is set.
export function DeadlineWorkloadView({ data }: { data: WorkloadData; search: DeadlineSearch }) {
  if (data.owners.length === 0) {
    return <EmptyState title="No open deadlines in this range" description="Nothing is waiting on an owner." />;
  }
  const largest = Math.max(1, ...data.owners.map((owner) => owner.open));
  return (
    <Card title="Workload" subtitle="Open deadlines by owner, with the next weeks">
      {data.truncated ? <p className="mut">Only the first 5,000 deadlines in this range are counted.</p> : null}
      <div className="list">
        {data.owners.map((owner) => (
          <div key={owner.ownerId ?? "unassigned"} style={{ display: "flex", flexDirection: "column", gap: 6, padding: "0 16px" }}>
            <span style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <b>{owner.ownerName}</b>
              <span className="mut">{owner.open} open</span>
            </span>
            <ProgressBar value={(owner.open / largest) * 100} label={owner.ownerName + ": " + String(owner.open) + " open"} />
            <span className="mut">
              {owner.weeks.slice(0, 4).map((week) => "Week of " + formatDate(new Date(week.weekStart + "T00:00:00.000Z")) + ": " + String(week.open)).join(" · ")}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
