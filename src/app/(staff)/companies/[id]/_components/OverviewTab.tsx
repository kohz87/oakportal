import { StatRow } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { OverviewStats } from "./OverviewStats";
import { SummaryContactsCard } from "./SummaryContactsCard";
import { SummaryOfficersCard } from "./SummaryOfficersCard";
import { SummaryProfileCard } from "./SummaryProfileCard";
import { SummaryShareholdersCard } from "./SummaryShareholdersCard";

export interface OverviewTabProps {
  companyId: string;
  view: CompanyView;
}

export function OverviewTab({ companyId, view }: OverviewTabProps) {
  return (
    <>
      <OverviewStats companyId={companyId} view={view} />
      <StatRow min={300}>
        <SummaryProfileCard companyId={companyId} view={view} />
        <SummaryOfficersCard companyId={companyId} view={view} />
        <SummaryShareholdersCard companyId={companyId} view={view} />
        <SummaryContactsCard companyId={companyId} view={view} />
      </StatRow>
    </>
  );
}
