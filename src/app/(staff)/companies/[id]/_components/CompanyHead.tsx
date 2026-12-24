import Link from "next/link";
import { ScoreWorkingSlot } from "@/components/score/ScoreWorkingSlot";
import { Avatar, ButtonLink, Pill, type SelectOption } from "@/components/ui";
import { BackLink } from "@/components/ui/BackLink";
import type { CompanyTab } from "./company-tabs";
import { CompanyTabs } from "./CompanyTabs";
import type { CompanyView } from "./company-view";
import { acraEntityStatusText } from "./acra-entity-status-text";
import { CompanyFact } from "./CompanyFact";
import { CompanyFacts } from "./CompanyFacts";
import { CompanyHeadMenuItems } from "./CompanyHeadMenuItems";
import { CompanyMoreMenu } from "./CompanyMoreMenu";
import { CompanyNewTask } from "./CompanyNewTask";
import { OwnerFact } from "./OwnerFact";
import { RiskFact } from "./RiskFact";
import { SharePointFact } from "./SharePointFact";
import { StageFact } from "./StageFact";
import { isNotYetIncorporated, NOT_YET_INCORPORATED_TEXT } from "@/lib/labels/is-not-yet-incorporated";

export interface CompanyHeadProps {
  companyId: string;
  view: CompanyView;
  tab: CompanyTab;
  /** The page's search as text: another tab, page or filter does not wait for Score. */
  search?: string;
  /** Unassigned plus every workspace member; empty when the person may not change the owner. */
  ownerOptions: readonly SelectOption[];
  /** SharePoint is switched on; while off, the folder fact does not open the folder. */
  sharePointOn?: boolean;
  /** The person may change the stage and the owner; without it both show as plain text. */
  canUpdate: boolean;
}

// The card at the top of the client page: crumb, avatar, title with the UEN, Edit and New task with a "…" menu for the other
// actions, then one row of five facts (stage, ACRA entity status, owner, risk, SharePoint folder), then the tabs.
export function CompanyHead({ companyId, view, tab, search, ownerOptions, sharePointOn = false, canUpdate }: CompanyHeadProps) {
  const c = view.company;
  const uen = c.uen.trim();
  const title = uen ? c.name + " (UEN: " + uen + ")" : c.name;
  const acra = acraEntityStatusText(c.status, view.verification);
  return (
    <section className="card">
      <BackLink fallback="/companies" />
      <div className="co-head">
        <div className="co-id">
          <Avatar name={c.name} className="co-hero" />
          <div className="co-meta">
            <span className="crumb" title={"Companies / " + c.name}>
              <Link href="/companies">Companies</Link>
              {" / " + c.name}
            </span>
            <h1 title={title} data-client-name={c.name}>
              {c.name}
              {uen ? (
                <>
                  {" "}
                  <span className="co-uen">{"(UEN: " + uen + ")"}</span>
                </>
              ) : null}
            </h1>
            {isNotYetIncorporated(c.incorporationDate) ? (
              <span>
                <Pill tone="amber">{NOT_YET_INCORPORATED_TEXT}</Pill>
              </span>
            ) : null}
          </div>
        </div>
        <div className="acts">
          <ButtonLink href={"/companies/" + companyId + "/edit"} icon="pen">
            Edit
          </ButtonLink>
          <CompanyNewTask companyId={companyId} companyName={c.name} />
          <CompanyMoreMenu>
            <CompanyHeadMenuItems companyId={companyId} />
          </CompanyMoreMenu>
        </div>
      </div>
      <CompanyFacts>
        <CompanyFact label="Client stage">
          <StageFact companyId={companyId} stage={c.stage} canChange={canUpdate} />
        </CompanyFact>
        <CompanyFact label="ACRA entity status" title={acra.tooltip}>
          <b>{acra.value}</b>
        </CompanyFact>
        <CompanyFact label="Relationship owner">
          <OwnerFact companyId={companyId} ownerUserId={c.ownerUserId} ownerName={c.ownerName} ownerOptions={ownerOptions} canChange={canUpdate} />
        </CompanyFact>
        <CompanyFact label="Risk assessment">
          <RiskFact companyId={companyId} riskRating={c.riskRating} />
        </CompanyFact>
        <CompanyFact label="SharePoint folder">
          <SharePointFact companyId={companyId} folder={view.sharePointFolder} sharePointOn={sharePointOn} />
        </CompanyFact>
      </CompanyFacts>
      <ScoreWorkingSlot resource="companies" resourceId={companyId} view={search} />
      <CompanyTabs companyId={companyId} value={tab} />
    </section>
  );
}
