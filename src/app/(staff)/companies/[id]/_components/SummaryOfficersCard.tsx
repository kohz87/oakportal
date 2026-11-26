import { Card, EmptyState, ListRow } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { humanizeEnum } from "@/lib/labels/humanize-enum";

export interface SummaryOfficersCardProps {
  companyId: string;
  view: CompanyView;
}

export function SummaryOfficersCard({ companyId, view }: SummaryOfficersCardProps) {
  const current = view.officers.filter((officer) => officer.isCurrent);
  const href = "/companies/" + companyId + "?tab=profile";
  return (
    <Card title="Officers" subtitle="Current appointments">
      {current.length === 0 ? (
        <EmptyState title="No current officers" />
      ) : (
        <div className="list">
          {current.map((officer) => (
            <ListRow key={officer.id} title={officer.name} subtitle={humanizeEnum(officer.role)} href={href} />
          ))}
        </div>
      )}
    </Card>
  );
}
