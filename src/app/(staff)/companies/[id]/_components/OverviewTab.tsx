import { StatRow } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { CompanyView } from "./company-view";
import { loadOverviewData } from "./load-overview-data";
import { OverviewStats } from "./OverviewStats";
import { SummaryActivityCard } from "./SummaryActivityCard";
import { SummaryComplianceCard } from "./SummaryComplianceCard";
import { SummaryDocumentsCard } from "./SummaryDocumentsCard";
import { SummaryPeopleCard } from "./SummaryPeopleCard";
import { SummaryProfileCard } from "./SummaryProfileCard";
import { SummaryServicesCard } from "./SummaryServicesCard";
import { SummaryTasksCard } from "./SummaryTasksCard";

export interface OverviewTabProps {
  companyId: string;
  view: CompanyView;
  ctx: Ctx;
}

// The overview as in the mockup: four figures, then seven cards.
export async function OverviewTab({ companyId, view, ctx }: OverviewTabProps) {
  const data = await loadOverviewData(ctx, companyId);
  return (
    <>
      <OverviewStats companyId={companyId} data={data} />
      <StatRow min={340}>
        <SummaryProfileCard companyId={companyId} view={view} />
        <SummaryPeopleCard companyId={companyId} view={view} />
        <SummaryComplianceCard view={view} data={data} />
        <SummaryServicesCard data={data} />
        <SummaryTasksCard companyId={companyId} data={data} canCreate={await hasPermission(ctx, "tasks", "create")} />
        <SummaryDocumentsCard data={data} />
        <SummaryActivityCard companyId={companyId} data={data} />
      </StatRow>
    </>
  );
}
