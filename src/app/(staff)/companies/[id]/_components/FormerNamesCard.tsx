import { Card, EmptyState, ListRow } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";

export interface FormerNamesCardProps {
  view: CompanyView;
}

export function FormerNamesCard({ view }: FormerNamesCardProps) {
  return (
    <Card title="Former names" subtitle="Names used before the current one">
      {view.formerNames.length === 0 ? (
        <EmptyState title="No former names" />
      ) : (
        <div className="list">
          {view.formerNames.map((name) => (
            <ListRow
              key={name.id}
              title={name.formerName}
              subtitle={dateText(name.effectiveFrom) + " to " + (name.effectiveTo ? dateText(name.effectiveTo) : "now")}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
