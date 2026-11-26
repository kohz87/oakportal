import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { CoverageService } from "./compute-coverage-issues";

// Every live client service with its live fee lines, shaped for the coverage rules.
export async function loadCoverageServices(ctx: Ctx): Promise<CoverageService[]> {
  const db = getScopedDb(ctx);
  const services = await db.clientService.findMany({
    where: { deletedAt: null },
    select: { id: true, companyId: true, status: true, billingDisposition: true },
  });
  const lines = await db.clientServiceFeeLine.findMany({
    where: { deletedAt: null, clientServiceId: { in: services.map((service) => service.id) } },
    select: {
      id: true,
      clientServiceId: true,
      isActive: true,
      billingTiming: true,
      billingFrequency: true,
      billingStartDate: true,
      postpaidTrigger: true,
      amountCents: true,
      tieredPricing: true,
      isIncluded: true,
    },
  });
  const byService = new Map<string, CoverageService["feeLines"]>();
  for (const line of lines) {
    const list = byService.get(line.clientServiceId) ?? [];
    list.push({
      id: line.id,
      isActive: line.isActive,
      billingTiming: line.billingTiming,
      billingFrequency: line.billingFrequency,
      billingStartDate: line.billingStartDate ? storedDayKey(line.billingStartDate) : null,
      postpaidTrigger: line.postpaidTrigger,
      amountCents: line.amountCents,
      tieredPricing: line.tieredPricing,
      isIncluded: line.isIncluded,
    });
    byService.set(line.clientServiceId, list);
  }
  return services.map((service) => ({
    id: service.id,
    companyId: service.companyId,
    status: service.status,
    billingDisposition: service.billingDisposition,
    feeLines: byService.get(service.id) ?? [],
  }));
}
