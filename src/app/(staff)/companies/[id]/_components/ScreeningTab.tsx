import { RefreshWhileRunning } from "@/app/(staff)/_shared/RefreshWhileRunning";
import { OpenMatch } from "@/app/(staff)/_shared/screening/OpenMatch";
import { RunCheckButton } from "@/app/(staff)/_shared/screening/RunCheckButton";
import { ScreeningRow } from "@/app/(staff)/_shared/screening/ScreeningRow";
import { standingText } from "@/app/(staff)/_shared/screening/standing-text";
import { Card, ListRow, Pill } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { riskText } from "@/lib/labels/risk-text";
import { riskTone } from "@/lib/labels/risk-tone";
import { getScreeningOverview } from "@/server/screening/get-screening-overview";
import { loadScreeningControls } from "@/server/screening/load-screening-controls";
import { screenedPeople } from "@/server/screening/screened-people";
import type { CompanyView } from "./company-view";
import { SetRiskForm } from "./SetRiskForm";

export interface ScreeningTabProps {
  companyId: string;
  ctx: Ctx;
  view: CompanyView;
}

const NOTHING = { status: "Not run", checkedOn: null, reportId: null, matchCount: 0, progress: null, failure: null } as const;

// The Screening tab (mockup): one row for the company and one for each officer and shareholder, each with its own status and report. A person's results are kept on their contact and are the same for every company.
// An Admin runs the check in Sentroweb from here; while it runs the page follows it. The risk rating is set by hand from the card's More menu.
export async function ScreeningTab({ companyId, ctx, view }: ScreeningTabProps) {
  const c = view.company;
  const people = screenedPeople(view);
  const [{ run, company, contacts }, controls] = await Promise.all([
    getScreeningOverview(ctx, companyId, people.flatMap(({ contactId }) => contactId ?? [])),
    loadScreeningControls(ctx, { companyId }),
  ]);
  const own = standingText("Entity", { ...company, status: c.screeningStatus ?? "Not run", checkedOn: c.screenedAt });
  const isRunning = run !== null || company.progress !== null || [...(contacts?.values() ?? [])].some(({ progress }) => progress !== null);
  return (
    <Card
      title="Screening"
      subtitle="Sentroweb AML/CFT checks of the company, its directors and shareholders. A possible match is never shown as clear."
      actions={
        <span className="acts">
          {controls && !run ? <RunCheckButton target={{ companyId }} name={c.name} candidates={controls.candidates} isReady={controls.address !== null} /> : null}
          <SetRiskForm companyId={companyId} riskRating={c.riskRating} />
        </span>
      }
    >
      <RefreshWhileRunning active={isRunning} />
      {run ? (
        <p className="run-note" role="status">
          {"Checking " + run.total + (run.total === 1 ? " name" : " names") + " in Sentroweb: " + run.done + " done."}
        </p>
      ) : null}
      <div className="list">
        <ListRow title="Risk rating" subtitle="Set by hand with More actions" right={<Pill tone={riskTone(c.riskRating)}>{riskText(c.riskRating)}</Pill>} />
        <ScreeningRow name={c.name} line={own.line} pill={own.pill} progress={company.progress} reportId={company.reportId} />
        {company.open ? <OpenMatch of={{ checkId: company.open.checkId }} matches={company.open.matches} matchCount={company.matchCount} address={controls?.address ?? null} canDecide={controls !== null} /> : null}
        {people.map(({ key, name, posts, contactId }) => {
          const result = contacts?.get(contactId ?? "");
          const { pill, line } = standingText(posts + (contacts === null ? " · you can’t see contacts" : result ? "" : " · no contact linked, so no results"), result ?? NOTHING);
          return <ScreeningRow key={key} name={name} href={result ? "/contacts/" + contactId : undefined} line={line} pill={contacts === null ? null : pill} progress={result?.progress ?? null} reportId={result?.reportId ?? null} />;
        })}
      </div>
    </Card>
  );
}
