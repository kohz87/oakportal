import type { SelectOption } from "@/components/ui";
import { StatRow } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import type { CompanyView } from "./company-view";
import { AddressesCard } from "./AddressesCard";
import { AuditorCard } from "./AuditorCard";
import { CapitalSummaryCard } from "./CapitalSummaryCard";
import { ChargesCard } from "./ChargesCard";
import { ComplianceCard } from "./ComplianceCard";
import { DirectorFeesCard } from "./DirectorFeesCard";
import { FormerNamesCard } from "./FormerNamesCard";
import { IdentityCard } from "./IdentityCard";
import { OfficersCard } from "./OfficersCard";
import { ShareCapitalCard } from "./ShareCapitalCard";
import { ShareholdersCard } from "./ShareholdersCard";

export interface ProfileTabProps {
  companyId: string;
  view: CompanyView;
  ctx: Ctx;
  /** Show the registers the mockup leaves out (revealed by the Compliance and capital card's button). */
  showMore?: boolean;
  /** The person may update the company (companies:update): the share capital and directors' fees cards get their actions. */
  canEdit?: boolean;
}

// The profile as in the mockup: three cards (identity, addresses and activity, compliance and capital), then officers
// and shareholders side by side, then the directors' fees by year. The registers the mockup leaves out (share capital classes, former names, charges,
// auditor, registrations) follow underneath once the Compliance and capital card's button shows them.
export function ProfileTab({ companyId, view, ctx, showMore = false, canEdit = false }: ProfileTabProps) {
  const contactOptions: SelectOption[] = view.contacts.flatMap((link) =>
    link.contact ? [{ value: link.contact.id, label: link.contact.fullName }] : [],
  );
  return (
    <>
      <StatRow min={340}>
        <IdentityCard view={view} />
        <AddressesCard view={view} />
        <CapitalSummaryCard view={view} moreHref={"/companies/" + companyId + "?tab=profile" + (showMore ? "" : "&more=1#registers")} showMore={showMore} />
      </StatRow>
      <StatRow min={420}>
        <OfficersCard companyId={companyId} view={view} contactOptions={contactOptions} />
        <ShareholdersCard companyId={companyId} view={view} contactOptions={contactOptions} />
      </StatRow>
      <DirectorFeesCard companyId={companyId} ctx={ctx} canEdit={canEdit} />
      {showMore ? (
        <div id="registers" className="registers-anchor">
        <StatRow min={340}>
          <ComplianceCard view={view} />
          <FormerNamesCard view={view} />
          <ChargesCard view={view} />
          <AuditorCard view={view} />
          <ShareCapitalCard companyId={companyId} view={view} canEdit={canEdit} />
        </StatRow>
        </div>
      ) : null}
    </>
  );
}
