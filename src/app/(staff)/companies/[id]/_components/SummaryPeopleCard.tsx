import { Card, EmptyState, ListRow } from "@/components/ui";
import { isSameName } from "@/lib/contacts/is-same-name";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { SamePerson } from "@/server/companies/same-person/load-same-person";
import { SamePersonAsk } from "../../../_shared/SamePersonAsk";
import type { CompanyView } from "./company-view";

export interface SummaryPeopleCardProps {
  companyId: string;
  view: CompanyView;
  /** What the record leaves open about its people (loadSamePerson). */
  same: SamePerson;
}

// "People" (mockup): current officers, each with their shareholding when they hold shares; shareholders who are not officers follow. Whose a holding is says the record (personKey), never the name: one that only has an officer's name
// stands by itself and says why, and the card asks whether they are one person until somebody says so.
export function SummaryPeopleCard({ companyId, view, same }: SummaryPeopleCardProps) {
  const officers = view.officers.filter((o) => o.isCurrent);
  const holders = view.shareholders.filter((h) => h.isCurrent);
  const href = "/companies/" + companyId + "?tab=profile";
  const nameOnly = (h: (typeof holders)[number]) => (!h.contactId && !h.hasIdNumber && officers.some((o) => isSameName(o.name, h.name)) ? " · recorded by name only" : "");
  // Two people of one name are told apart by the end of their ID numbers.
  const ending = (one: { name: string; personKey: string; idNumberLast4: string | null }) => (one.idNumberLast4 && [...officers, ...holders].some((o) => o.personKey !== one.personKey && isSameName(o.name, one.name)) ? " · ID ending " + one.idNumberLast4 : "");
  const rows = [
    ...officers.map((o) => {
      const held = holders.find((h) => h.personKey === o.personKey);
      const share = held?.percentageHeld ? " · " + held.percentageHeld + "% shareholder" : "";
      return { key: "o" + o.id, title: o.name, subtitle: humanizeEnum(o.role) + share + ending(o) };
    }),
    ...holders
      .filter((h) => !officers.some((o) => o.personKey === h.personKey))
      .map((h) => ({ key: "h" + h.id, title: h.name, subtitle: "Shareholder" + (h.percentageHeld ? " · " + h.percentageHeld + "%" : "") + nameOnly(h) + ending(h) })),
  ];
  return (
    <Card title="People" subtitle="Officers and shareholders">
      <SamePersonAsk companyId={companyId} initial={same} isWithEarlier />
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
