import { Card, EmptyState, ListRow } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { formerNamePeriodText } from "./former-name-period-text";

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
              subtitle={formerNamePeriodText(name)}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
