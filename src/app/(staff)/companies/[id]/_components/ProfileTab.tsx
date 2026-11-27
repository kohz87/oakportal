import type { SelectOption } from "@/components/ui";
import { StatRow } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { AddressesCard } from "./AddressesCard";
import { AuditorCard } from "./AuditorCard";
import { CapitalSummaryCard } from "./CapitalSummaryCard";
import { ChargesCard } from "./ChargesCard";
import { ComplianceCard } from "./ComplianceCard";
import { FormerNamesCard } from "./FormerNamesCard";
import { IdentityCard } from "./IdentityCard";
import { OfficersCard } from "./OfficersCard";
import { ShareCapitalCard } from "./ShareCapitalCard";
import { ShareholdersCard } from "./ShareholdersCard";

export interface ProfileTabProps {
  companyId: string;
  view: CompanyView;
  /** Show the registers the mockup leaves out (revealed from the Compliance and capital card's More menu). */
  showMore?: boolean;
}

// The profile as in the mockup: three cards (identity, addresses and activity, compliance and capital), then officers
// and shareholders side by side. The registers the mockup leaves out (share capital classes, former names, charges,
// auditor, registrations) follow underneath once the Compliance and capital card's More menu shows them.
export function ProfileTab({ companyId, view, showMore = false }: ProfileTabProps) {
  const contactOptions: SelectOption[] = view.contacts.flatMap((link) =>
    link.contact ? [{ value: link.contact.id, label: link.contact.fullName }] : [],
  );
  return (
    <>
      <StatRow min={340}>
        <IdentityCard view={view} />
        <AddressesCard view={view} />
        <CapitalSummaryCard view={view} moreHref={"/companies/" + companyId + "?tab=profile" + (showMore ? "" : "&more=1")} showMore={showMore} />
      </StatRow>
      <StatRow min={420}>
        <OfficersCard companyId={companyId} view={view} contactOptions={contactOptions} />
        <ShareholdersCard companyId={companyId} view={view} contactOptions={contactOptions} />
      </StatRow>
      {showMore ? (
        <StatRow min={340}>
          <ComplianceCard view={view} />
          <FormerNamesCard view={view} />
          <ChargesCard view={view} />
          <AuditorCard view={view} />
          <ShareCapitalCard view={view} />
        </StatRow>
      ) : null}
    </>
  );
}
