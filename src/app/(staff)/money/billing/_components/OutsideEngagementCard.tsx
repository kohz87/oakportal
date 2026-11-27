import { shortCompanyName } from "@/lib/labels/short-company-name";
import { Card, EmptyState, ListRow, Pill } from "@/components/ui";
import type { OutsideEngagementRow } from "@/server/billing/outside/list-outside-engagement";

export interface OutsideEngagementCardProps {
  rows: OutsideEngagementRow[];
}

// Work done for companies that no active fee covers, with the suggested action.
export function OutsideEngagementCard({ rows }: OutsideEngagementCardProps) {
  return (
    <Card title="Outside the engagement" subtitle="Work done that no service covers">
      {rows.length === 0 ? (
        <EmptyState title="Nothing outside the engagement" description="Every company with recent work has a fee line." />
      ) : (
        <div className="list">
          {rows.map((row) => (
            <ListRow
              key={row.companyId}
              href={"/companies/" + row.companyId + "?tab=billing"}
              title={shortCompanyName(row.companyName)}
              subtitle={row.documents + " document" + (row.documents === 1 ? "" : "s") + " and " + row.tasks + " completed task" + (row.tasks === 1 ? "" : "s") + " in the last 12 months"}
              right={<Pill tone={row.action === "Add fee" ? "violet" : "grey"}>{row.action}</Pill>}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
