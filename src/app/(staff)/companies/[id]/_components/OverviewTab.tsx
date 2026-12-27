import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadSamePerson } from "@/server/companies/same-person/load-same-person";
import type { CompanyView } from "./company-view";
import { loadOverviewData } from "./load-overview-data";
import { OverviewStats } from "./OverviewStats";
import { SummaryActivityCard } from "./SummaryActivityCard";
import { SummaryBillingCard } from "./SummaryBillingCard";
import { SummaryComplianceCard } from "./SummaryComplianceCard";
import { SummaryDocumentsCard } from "./SummaryDocumentsCard";
import { SummaryPeopleCard } from "./SummaryPeopleCard";
import { SummaryProfileCard } from "./SummaryProfileCard";
import { SummaryServicesCard } from "./SummaryServicesCard";
import { SummaryShareCapitalCard } from "./SummaryShareCapitalCard";
import { SummaryTasksCard } from "./SummaryTasksCard";

export interface OverviewTabProps {
  companyId: string;
  view: CompanyView;
  ctx: Ctx;
}

// The overview: four figures, then the card grid (4 columns on a desktop, 2 on a tablet, 1 on a phone). Placement is by class: the
// profile takes two columns, Documents three, and Activity closes the last row (see .ov-grid in companies.css).
export async function OverviewTab({ companyId, view, ctx }: OverviewTabProps) {
  const [data, same] = await Promise.all([loadOverviewData(ctx, companyId), loadSamePerson(ctx, { companyId })]);
  // Row 2 holds four cards. When Tasks or Billing is hidden (no permission), the card next to the hidden one takes two columns (Compliance when Tasks is hidden, Services when Billing is hidden, both when both are), so no cell is left empty on a desktop or a tablet.
  return (
    <>
      <OverviewStats companyId={companyId} data={data} />
      <div className="ov-grid">
        <SummaryProfileCard companyId={companyId} view={view} periods={data.periods} className="ov-2" />
        <SummaryShareCapitalCard companyId={companyId} view={view} />
        <SummaryPeopleCard companyId={companyId} view={view} same={same} />
        <SummaryTasksCard companyId={companyId} data={data} canCreate={await hasPermission(ctx, "tasks", "create")} />
        <SummaryComplianceCard view={view} data={data} className={!data.tasks ? "ov-2" : undefined} />
        <SummaryServicesCard data={data} className={!data.billing ? "ov-2" : undefined} />
        <SummaryBillingCard companyId={companyId} data={data} />
        <SummaryDocumentsCard companyId={companyId} data={data} className="ov-3" />
        <SummaryActivityCard companyId={companyId} data={data} className="ov-last" />
      </div>
    </>
  );
}
