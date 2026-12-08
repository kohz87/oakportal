import Link from "next/link";
import { HandToScoreSlot } from "@/components/score/HandToScoreSlot";
import { ScoreWorkingSlot } from "@/components/score/ScoreWorkingSlot";
import { Avatar, ButtonLink, DeferredControl, Pill, type SelectOption } from "@/components/ui";
import type { CompanyTab } from "./company-tabs";
import { CompanyTabs } from "./CompanyTabs";
import type { CompanyView } from "./company-view";
import { fyeLabel } from "@/lib/labels/fye-label";
import { companyVerificationText } from "./company-verification-text";
import { CompanyNewTask } from "./CompanyNewTask";
import { OwnerChangeButton } from "./OwnerChangeButton";
import { isNotYetIncorporated, NOT_YET_INCORPORATED_TEXT } from "@/lib/labels/is-not-yet-incorporated";
import { riskText } from "@/lib/labels/risk-text";
import { riskTone } from "@/lib/labels/risk-tone";
import { StageChips } from "./StageChips";
import { SharePointPill } from "./SharePointPill";
import { httpsUrlOrNull } from "@/lib/sharepoint/https-url-or-null";

export interface CompanyHeadProps {
  companyId: string;
  view: CompanyView;
  tab: CompanyTab;
  ownerOptions: readonly SelectOption[];
  /** SharePoint is switched on; while off, the pill does not link to the folder. */
  sharePointOn?: boolean;
}

// The card at the top of the client page: name, lifecycle stage, risk, owner, the actions and the tabs. The Sentroweb
// check is a deferred feature (DeferredControl); the SharePoint pill shows only when the company has a folder mapped.
export function CompanyHead({ companyId, view, tab, ownerOptions, sharePointOn = false }: CompanyHeadProps) {
  const c = view.company;
  const verified = companyVerificationText(c.status, view.verification);
  return (
    <section className="card">
      <div className="co-head">
        <div className="co-id">
          <Avatar name={c.name} className="co-hero" />
          <div className="co-meta">
            <span className="crumb" title={"Companies / " + c.name}>
              <Link href="/companies">Companies</Link>
              {" / " + c.name}
            </span>
            <h1 title={c.name} data-client-name={c.name}>
              {c.name}
            </h1>
            <span className="co-meta-line">
              <span>{"UEN " + c.uen}</span>
              <span title={verified.tooltip}>{verified.badge}</span>
              <span>{"FYE " + (fyeLabel(c.financialYearEndDay, c.financialYearEndMonth) ?? "Not set")}</span>
              <span>{"Owner " + (c.ownerName ?? "Unassigned")}</span>
            </span>
          </div>
        </div>
        <div className="acts">
          <HandToScoreSlot kind="HAND_COMPANY" resource="companies" resourceId={companyId} />
          <DeferredControl label="Sentroweb check" connector="Sentroweb" />
          <OwnerChangeButton companyId={companyId} ownerUserId={c.ownerUserId} ownerOptions={ownerOptions} />
          <ButtonLink href={"/companies/" + companyId + "/edit"} icon="pen">
            Edit
          </ButtonLink>
          <CompanyNewTask companyId={companyId} companyName={c.name} />
        </div>
      </div>
      <div className="co-bar">
        <StageChips companyId={companyId} stage={c.stage} />
        <span className="co-pills">
          <Pill tone={riskTone(c.riskRating)}>{riskText(c.riskRating)}</Pill>
          {isNotYetIncorporated(c.incorporationDate) ? <Pill tone="amber">{NOT_YET_INCORPORATED_TEXT}</Pill> : null}
          {view.sharePointFolder ? <SharePointPill folderUrl={sharePointOn ? httpsUrlOrNull(view.sharePointFolder.folderWebUrl) : null} /> : null}
        </span>
      </div>
      <ScoreWorkingSlot resource="companies" resourceId={companyId} />
      <CompanyTabs companyId={companyId} value={tab} />
    </section>
  );
}
