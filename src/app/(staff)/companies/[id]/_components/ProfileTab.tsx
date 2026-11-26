import type { SelectOption } from "@/components/ui";
import { StatRow } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { AddressesCard } from "./AddressesCard";
import { AuditorCard } from "./AuditorCard";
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

// Every profile field, with the officer and shareholder registers at the bottom.
export function ProfileTab({ companyId, view }: ProfileTabProps) {
  const contactOptions: SelectOption[] = view.contacts.flatMap((link) =>
    link.contact ? [{ value: link.contact.id, label: link.contact.fullName }] : [],
  );
  return (
    <>
      <StatRow min={300}>
        <IdentityCard companyId={companyId} view={view} />
        <AddressesCard view={view} />
        <ComplianceCard view={view} />
      </StatRow>
      <StatRow min={300}>
        <ShareCapitalCard view={view} />
        <FormerNamesCard view={view} />
        <ChargesCard view={view} />
        <AuditorCard view={view} />
      </StatRow>
      <StatRow min={280}>
        <OfficersCard companyId={companyId} view={view} contactOptions={contactOptions} />
        <ShareholdersCard companyId={companyId} view={view} contactOptions={contactOptions} />
      </StatRow>
    </>
  );
}
