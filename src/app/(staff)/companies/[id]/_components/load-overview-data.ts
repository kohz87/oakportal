import type { Ctx } from "@/lib/ctx/types";
import { listAuditForCompany } from "@/server/audit-history/list-audit-for-company";
import { listCompanyBilling } from "@/server/billing/list/list-company-billing";
import { listCompanyFeeLines } from "@/server/billing/fee-lines/list-company-fee-lines";
import { listClientServices } from "@/server/client-services/list-client-services";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { getTaskCounts } from "@/server/tasks/get-task-counts";
import { listTasks } from "@/server/tasks/list-tasks";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadIfPermitted } from "../../_lib/load-if-permitted";
import { loadCompanyGenerated } from "./documents/load-company-generated";
import { loadStoredFinancialPeriods } from "./load-stored-financial-periods";

// What the Overview tab reads besides the company record. Each source has its own permission, so a section the
// person cannot read comes back null and the page still opens for someone who only has companies:read.
export async function loadOverviewData(ctx: Ctx, companyId: string) {
  const [deadlines, services, envelopes, billing, tasks, vault, generated, audit, fees, periods] = await Promise.all([
    loadIfPermitted(() => listDeadlines(ctx, { companyId, status: ["OPEN"], limit: 20 })),
    loadIfPermitted(() => listClientServices(ctx, { companyId })),
    loadIfPermitted(() => listEnvelopes(ctx, { companyId })),
    loadIfPermitted(() => listCompanyBilling(ctx, companyId)),
    loadIfPermitted(async () => ({ rows: (await listTasks(ctx, { companyId, open: true, limit: 5 })).rows, open: (await getTaskCounts(ctx, { companyId })).open })),
    loadIfPermitted(() => listVaultDocuments(ctx, { companyId, limit: 6, withCounts: false })),
    loadCompanyGenerated(ctx, companyId),
    loadIfPermitted(() => listAuditForCompany(ctx, { companyId, limit: 2 })),
    loadIfPermitted(() => listCompanyFeeLines(ctx, companyId)),
    loadStoredFinancialPeriods(ctx, companyId),
  ]);
  return { deadlines: deadlines?.rows ?? null, services, envelopes, billing: billing?.items ?? null, tasks, vault: vault?.rows ?? null, generated, audit, fees, periods };
}

export type OverviewData = Awaited<ReturnType<typeof loadOverviewData>>;
