import { Card, EmptyState } from "@/components/ui";
import type { getDeadlineWorkload } from "@/server/deadlines/get-deadline-workload";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

type WorkloadData = Awaited<ReturnType<typeof getDeadlineWorkload>>;

// Open filings per owner (mockup: "n open, n overdue", a bar that turns red when the owner has overdue items).
// Owner here is the monitoring owner, or the client's owner when none is set; deadlines with neither are in Unassigned.
export function DeadlineWorkloadView({ data }: { data: WorkloadData; search: DeadlineSearch }) {
  if (data.owners.length === 0) {
    return <EmptyState title="No open deadlines" description="Nothing is waiting on an owner." />;
  }
  return (
    <Card title="Workload" subtitle="Open filings by client owner">
      {data.truncated ? <p className="foot-note">Only the first 5,000 deadlines in this range are counted.</p> : null}
      <div className="wl-list">
        {data.owners.map((owner) => {
          const overdue = owner.overdue;
          const width = Math.min(100, owner.open * 10);
          return (
            <div key={owner.ownerId ?? "unassigned"} className="wl-row">
              <span className="wl-head">
                <b>{owner.ownerName}</b>
                <span className="wl-count">{owner.open + " open" + (overdue > 0 ? ", " + overdue + " overdue" : "")}</span>
              </span>
              <div className="bar" role="img" aria-label={owner.ownerName + ": " + String(owner.open) + " open"}>
                <span className={overdue > 0 ? "wl-red" : undefined} style={{ width: width + "%" }} />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
