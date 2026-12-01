import { Card, EmptyState } from "@/components/ui";
import type { getDeadlineWorkload } from "@/server/deadlines/get-deadline-workload";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

type WorkloadData = Awaited<ReturnType<typeof getDeadlineWorkload>>;

// Open filings per owner (mockup: "n open, n overdue"). The bar is as long as the owner's open filings, and its red part is the overdue share.
// Owner here is the monitoring owner, or the client's owner when none is set; deadlines with neither are in Unassigned.
export function DeadlineWorkloadView({ data }: { data: WorkloadData; search: DeadlineSearch }) {
  if (data.owners.length === 0) {
    return <EmptyState title="No open deadlines" description="Nothing is waiting on an owner." />;
  }
  // Bars share one scale: the busiest owner fills the bar, the others are drawn in proportion.
  const busiest = Math.max(1, ...data.owners.map((o) => o.open));
  return (
    <Card title="Workload" subtitle="Open filings by client owner">
      {data.truncated ? <p className="foot-note">Only the first 5,000 deadlines in this range are counted.</p> : null}
      <div className="wl-list">
        {data.owners.map((owner) => {
          const overdue = owner.overdue;
          const width = Math.max(owner.open > 0 ? 2 : 0, Math.round((owner.open / busiest) * 100));
          return (
            <div key={owner.ownerId ?? "unassigned"} className="wl-row">
              <span className="wl-head">
                <b>{owner.ownerName}</b>
                <span className="wl-count">{owner.open + " open" + (overdue > 0 ? ", " + overdue + " overdue" : "")}</span>
              </span>
              <div className="bar" role="img" aria-label={owner.ownerName + ": " + String(owner.open) + " open" + (overdue > 0 ? ", " + String(overdue) + " overdue" : "")}>
                <span className="wl-split" style={{ width: width + "%" }}>
                  {overdue > 0 ? <span className="wl-red" style={{ flexGrow: overdue }} /> : null}
                  {owner.open - overdue > 0 ? <span className="wl-rest" style={{ flexGrow: owner.open - overdue }} /> : null}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
