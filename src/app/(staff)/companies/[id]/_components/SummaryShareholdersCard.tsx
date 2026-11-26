import { Card, EmptyState, ListRow } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { sharesText } from "./shares-text";

export interface SummaryShareholdersCardProps {
  companyId: string;
  view: CompanyView;
}

export function SummaryShareholdersCard({ companyId, view }: SummaryShareholdersCardProps) {
  const current = view.shareholders.filter((holder) => holder.isCurrent);
  const href = "/companies/" + companyId + "?tab=profile";
  return (
    <Card title="Shareholders" subtitle="Current holdings">
      {current.length === 0 ? (
        <EmptyState title="No current shareholders" />
      ) : (
        <div className="list">
          {current.map((holder) => (
            <ListRow
              key={holder.id}
              title={holder.name}
              subtitle={
                sharesText(holder.numberOfShares) +
                " shares" +
                (holder.percentageHeld ? " · " + holder.percentageHeld + "%" : "") +
                " · " +
                humanizeEnum(holder.shareholderType)
              }
              href={href}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
