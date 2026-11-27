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
}

// The profile as in the mockup: three cards (identity, addresses and activity, compliance and capital), then officers
// and shareholders side by side. The registers the mockup leaves out (share capital classes, former names, charges,
// auditor, registrations) follow underneath.
export function ProfileTab({ companyId, view }: ProfileTabProps) {
  const contactOptions: SelectOption[] = view.contacts.flatMap((link) =>
    link.contact ? [{ value: link.contact.id, label: link.contact.fullName }] : [],
  );
  return (
    <>
      <StatRow min={340}>
        <IdentityCard view={view} />
        <AddressesCard view={view} />
        <CapitalSummaryCard view={view} />
      </StatRow>
      <StatRow min={420}>
        <OfficersCard companyId={companyId} view={view} contactOptions={contactOptions} />
        <ShareholdersCard companyId={companyId} view={view} contactOptions={contactOptions} />
      </StatRow>
      <StatRow min={340}>
        <ComplianceCard view={view} />
        <FormerNamesCard view={view} />
        <ChargesCard view={view} />
        <AuditorCard view={view} />
        <ShareCapitalCard view={view} />
      </StatRow>
    </>
  );
}
