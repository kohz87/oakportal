import Link from "next/link";
import { Card, EmptyState, Pill } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import { deadlineStatusView } from "@/app/(staff)/deadlines/_lib/deadline-status-view";

export type NextDeadline = { id: string; milestoneKey: string; dueDay: string; status: string; timing: string | null };

// The next open deadlines of the service. Each opens its drawer on the deadlines screen.
export function ServiceNextDeadlines({ deadlines }: { deadlines: NextDeadline[] }) {
  return (
    <Card title="Next deadlines" subtitle="Open deadlines, earliest first">
      {deadlines.length === 0 ? (
        <EmptyState title="Nothing open" description="No open deadlines for this service." />
      ) : (
        <div className="list">
          {deadlines.map((deadline) => {
            const view = deadlineStatusView(deadline.status, deadline.timing);
            return (
              <div key={deadline.id} className="stack" style={{ padding: "0 16px" }}>
                <Link href={"/deadlines?deadline=" + deadline.id} scroll={false}>
                  <b>{deadline.milestoneKey}</b>
                </Link>
                <span className="mut">Due {formatDate(new Date(deadline.dueDay + "T00:00:00.000Z"))}</span>
                <span>
                  <Pill tone={view.tone}>{view.label}</Pill>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
