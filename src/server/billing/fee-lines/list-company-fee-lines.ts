import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { listFeeLines, type FeeLineRow } from "./list-fee-lines";

export type CompanyServiceFees = {
  clientServiceId: string;
  serviceName: string;
  billingDisposition: string;
  billingNotRequiredReason: string | null;
  lines: FeeLineRow[];
};

// The live services of one company with their fee lines, for the company's Billing tab.
export async function listCompanyFeeLines(ctx: Ctx, companyId: string): Promise<CompanyServiceFees[]> {
  await requirePermission(ctx, "billing", "read");
  const services = await getScopedDb(ctx).clientService.findMany({
    where: { companyId, deletedAt: null, status: { not: "ENDED" } },
    select: { id: true, serviceName: true, billingDisposition: true, billingNotRequiredReason: true },
    orderBy: [{ serviceName: "asc" }, { id: "asc" }],
  });
  return Promise.all(services.map(async (service) => ({
    clientServiceId: service.id,
    serviceName: service.serviceName,
    billingDisposition: service.billingDisposition,
    billingNotRequiredReason: service.billingNotRequiredReason,
    lines: await listFeeLines(ctx, service.id),
  })));
}
