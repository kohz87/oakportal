import Link from "next/link";
import { Card, EmptyState, Pill } from "@/components/ui";
import { fieldLabel } from "@/lib/labels/field-label";
import { formatDate } from "@/lib/time/format";
import { deadlineStatusView } from "@/app/(staff)/deadlines/_lib/deadline-status-view";

export type NextDeadline = { id: string; milestoneKey: string; ruleName?: string | null; dueDay: string; status: string; timing: string | null; /** A client deadline that is not linked to this service yet. */ unlinked?: boolean };

// The next open deadlines of the service. Each opens its drawer on the deadlines screen. A rule with several steps in the list adds the step to
// its name, so that no two read the same.
export function ServiceNextDeadlines({ deadlines }: { deadlines: NextDeadline[] }) {
  const nameOf = ({ ruleName, milestoneKey }: NextDeadline): string => {
    if (!ruleName) return fieldLabel(milestoneKey);
    const severalSteps = deadlines.some((other) => other.ruleName === ruleName && other.milestoneKey !== milestoneKey);
    return severalSteps ? ruleName + " · " + fieldLabel(milestoneKey) : ruleName;
  };
  return (
    <Card title="Next deadlines" subtitle="Open deadlines, earliest first">
      {deadlines.some((deadline) => deadline.unlinked) ? <p className="foot-note">These are the client&apos;s own deadlines for this service&apos;s rules. They are not linked to the service yet.</p> : null}
      {deadlines.length === 0 ? (
        <EmptyState title="No open deadlines for this service" />
      ) : (
        <div className="list">
          {deadlines.map((deadline) => {
            const view = deadlineStatusView(deadline.status, deadline.timing);
            return (
              <div key={deadline.id} className="stack pad-x">
                <Link href={"/deadlines?deadline=" + deadline.id} scroll={false}>
                  <b>{nameOf(deadline)}</b>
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
