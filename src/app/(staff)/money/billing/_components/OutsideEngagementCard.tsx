import { shortCompanyName } from "@/lib/labels/short-company-name";
import { ButtonLink, Card, EmptyState, ListRow } from "@/components/ui";
import type { OutsideEngagementRow } from "@/server/billing/outside/list-outside-engagement";

export interface OutsideEngagementCardProps {
  rows: OutsideEngagementRow[];
}

// Work done for companies that no active fee covers, with the suggested action as a button. "Add fee" opens the company's fee lines
// (it has an active service with no fee line); "Review" opens its services (it has no active service to bill against).
export function OutsideEngagementCard({ rows }: OutsideEngagementCardProps) {
  return (
    <Card title="Outside the engagement" subtitle="Work done that no service covers">
      {rows.length === 0 ? (
        <EmptyState title="Nothing outside the engagement" description="Every company with recent work has a fee line." />
      ) : (
        <div className="list">
          {rows.map((row) => {
            const adding = row.action === "Add fee";
            const done = [
              row.documents > 0 ? row.documents + " document" + (row.documents === 1 ? "" : "s") : null,
              row.tasks > 0 ? row.tasks + " completed task" + (row.tasks === 1 ? "" : "s") : null,
            ].filter(Boolean).join(" and ");
            return (
              <ListRow
                key={row.companyId}
                title={shortCompanyName(row.companyName)}
                subtitle={
                  done + " in the last 12 months. " +
                  (adding ? "It has an active service with no fee line." : "It has no active service to bill.")
                }
                right={
                  <ButtonLink
                    size="sm"
                    variant={adding ? "primary" : "default"}
                    href={"/companies/" + row.companyId + (adding ? "?tab=billing&more=1#billing-fees" : "?tab=services")}
                    aria-label={(adding ? "Add a fee for " : "Review the services of ") + row.companyName}
                  >
                    {row.action}
                  </ButtonLink>
                }
              />
            );
          })}
        </div>
      )}
    </Card>
  );
}
