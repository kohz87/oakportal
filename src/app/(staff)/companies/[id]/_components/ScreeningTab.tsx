import { Card, ClipText, DeferredControl, ListRow, Pill, StatusPill } from "@/components/ui";
import { riskText } from "@/lib/labels/risk-text";
import { riskTone } from "@/lib/labels/risk-tone";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { SetRiskForm } from "./SetRiskForm";

export interface ScreeningTabProps {
  companyId: string;
  view: CompanyView;
}

// The Screening tab (mockup): one row for the company and one for each current officer, each with its status. The
// company's result is stored; per-person results arrive with Sentroweb, after launch, so a person is never shown as clear (any other
// company status carries to them). Run check is deferred (DeferredControl); the risk rating is shown in the first row and is set by hand from the card's More menu.
export function ScreeningTab({ companyId, view }: ScreeningTabProps) {
  const c = view.company;
  const status = c.screeningStatus ?? "Not run";
  const personStatus = status.toLowerCase() === "clear" ? "Not run" : status;
  const people = view.officers.filter((officer) => officer.isCurrent);
  return (
    <Card
      title="Screening"
      subtitle="Sentroweb AML/CFT checks of the company, its directors and shareholders. A possible match is never shown as clear."
      actions={
        <span className="acts">
          <DeferredControl label="Run check" size="sm" />
          <SetRiskForm companyId={companyId} riskRating={c.riskRating} />
        </span>
      }
    >
      <p className="foot-note">
        Screening runs through Sentroweb, which comes after launch. Until then, set the risk rating by hand (More actions).
      </p>
      <div className="list">
        <ListRow title="Risk rating" subtitle="Set by hand with More actions" right={<Pill tone={riskTone(c.riskRating)}>{riskText(c.riskRating)}</Pill>} />
        <ListRow
          title={<ClipText text={c.name} />}
          subtitle={"Entity" + (c.screenedAt ? " · last screened " + dateText(c.screenedAt) : "")}
          right={<StatusPill status={status} />}
        />
        {people.map((person) => (
          <ListRow key={person.id} title={<ClipText text={person.name} />} subtitle={humanizeEnum(person.role)} right={<StatusPill status={personStatus} />} />
        ))}
      </div>
    </Card>
  );
}
