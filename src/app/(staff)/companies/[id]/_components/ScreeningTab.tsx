import { Card, DeferredControl, ListRow, StatusPill } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { SetRiskForm } from "./SetRiskForm";

export interface ScreeningTabProps {
  companyId: string;
  view: CompanyView;
}

// The Screening tab (mockup): one row for the company and one for each current officer, each with its status. The
// company's result is stored; per-person results arrive with the Sentroweb connector, so people show the company's
// status and a possible match is never shown as clear. Run check is deferred (DeferredControl); the risk rating is set by hand from the card's More menu.
export function ScreeningTab({ companyId, view }: ScreeningTabProps) {
  const c = view.company;
  const status = c.screeningStatus ?? "Not run";
  const people = view.officers.filter((officer) => officer.isCurrent);
  return (
    <Card
      title="Screening"
      subtitle="Sentroweb AML/CFT checks of the company, its directors and shareholders. A possible match is never shown as clear."
      actions={
        <span className="acts">
          <DeferredControl label="Run check" connector="Sentroweb" size="sm" />
          <SetRiskForm companyId={companyId} riskRating={c.riskRating} />
        </span>
      }
    >
      <div className="list">
        <ListRow
          title={c.name}
          subtitle={"Entity" + (c.screenedAt ? " · last screened " + dateText(c.screenedAt) : "")}
          right={<StatusPill status={status} />}
        />
        {people.map((person) => (
          <ListRow key={person.id} title={person.name} subtitle={humanizeEnum(person.role)} right={<StatusPill status={status} />} />
        ))}
      </div>
    </Card>
  );
}
