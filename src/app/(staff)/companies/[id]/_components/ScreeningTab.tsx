import { Card, DeferredControl, ListRow, Pill, StatusPill } from "@/components/ui";
import { riskText } from "@/lib/labels/risk-text";
import { riskTone } from "@/lib/labels/risk-tone";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import type { Ctx } from "@/lib/ctx/types";
import { listScreeningStatuses } from "@/server/contacts/screening/list-screening-statuses";
import { loadIfPermitted } from "../../_lib/load-if-permitted";
import { screeningPeople } from "./screening-people";
import { SetRiskForm } from "./SetRiskForm";

export interface ScreeningTabProps {
  companyId: string;
  ctx: Ctx;
  view: CompanyView;
}

// The Screening tab (mockup): one row for the company and one for each officer and shareholder, each with its own status. A
// person's results are kept on their contact, where an Admin adds them, and are the same for every company. Run check is deferred (DeferredControl); the risk rating is shown in the first row and is set by hand from the card's More menu.
export async function ScreeningTab({ companyId, ctx, view }: ScreeningTabProps) {
  const c = view.company;
  const status = c.screeningStatus ?? "Not run";
  const people = screeningPeople(view);
  const results = await loadIfPermitted(() => listScreeningStatuses(ctx, people.flatMap(({ contactId }) => contactId ?? [])));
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
        Open a person to see their results; an Admin adds them there. Running the check from here through Sentroweb is not connected yet.
      </p>
      <div className="list">
        <ListRow title="Risk rating" subtitle="Set by hand with More actions" right={<Pill tone={riskTone(c.riskRating)}>{riskText(c.riskRating)}</Pill>} />
        <ListRow
          title={c.name}
          subtitle={"Entity" + (c.screenedAt ? " · last screened " + dateText(c.screenedAt) : "")}
          right={<StatusPill status={status} />}
        />
        {people.map(({ key, name, posts, contactId }) => {
          const result = contactId ? results?.get(contactId) : undefined;
          return (
            <ListRow
              key={key}
              title={name}
              subtitle={posts + (results === null ? " · you can’t see contacts" : !result ? " · no contact linked, so no results" : result.checkedOn ? " · last screened " + dateText(result.checkedOn) : "")}
              right={results === null ? undefined : <StatusPill status={result?.status ?? "Not run"} />}
              href={result ? "/contacts/" + contactId : undefined}
            />
          );
        })}
      </div>
    </Card>
  );
}
