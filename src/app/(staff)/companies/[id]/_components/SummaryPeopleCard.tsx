import { Card, EmptyState, ListRow } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { CompanyView } from "./company-view";

export interface SummaryPeopleCardProps {
  companyId: string;
  view: CompanyView;
}

// "People" (mockup): current officers, each with their shareholding when they hold shares; shareholders who are not officers follow. Whose a holding is says the record (personKey), never the name: one that only has an officer's name
// stands by itself and says why.
export function SummaryPeopleCard({ companyId, view }: SummaryPeopleCardProps) {
  const officers = view.officers.filter((o) => o.isCurrent);
  const holders = view.shareholders.filter((h) => h.isCurrent);
  const href = "/companies/" + companyId + "?tab=profile";
  const nameOnly = (h: (typeof holders)[number]) => (!h.contactId && !h.idNumberLast4 && officers.some((o) => o.name.trim().toLowerCase() === h.name.trim().toLowerCase()) ? " · recorded by name only" : "");
  const rows = [
    ...officers.map((o) => {
      const held = holders.find((h) => h.personKey === o.personKey);
      const share = held?.percentageHeld ? " · " + held.percentageHeld + "% shareholder" : "";
      return { key: "o" + o.id, title: o.name, subtitle: humanizeEnum(o.role) + share };
    }),
    ...holders
      .filter((h) => !officers.some((o) => o.personKey === h.personKey))
      .map((h) => ({ key: "h" + h.id, title: h.name, subtitle: "Shareholder" + (h.percentageHeld ? " · " + h.percentageHeld + "%" : "") + nameOnly(h) })),
  ];
  return (
    <Card title="People" subtitle="Officers and shareholders">
      {rows.length === 0 ? (
        <EmptyState title="No officers or shareholders yet" />
      ) : (
        <div className="list">
          {rows.map((r) => (
            <ListRow key={r.key} title={r.title} subtitle={r.subtitle} href={href} />
          ))}
        </div>
      )}
    </Card>
  );
}
