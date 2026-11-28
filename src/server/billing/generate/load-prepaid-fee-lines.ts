import type { ScopedTx } from "@/lib/db/scoped-types";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

export type PrepaidFeeLine = {
  id: string;
  companyId: string;
  clientServiceId: string;
  billingFrequency: "MONTHLY" | "QUARTERLY" | "SEMI_ANNUALLY" | "ANNUALLY" | "ONE_TIME" | "CUSTOM";
  startDayKey: string;
  endDayKey: string | null;
  amountCents: bigint;
  currency: string;
};

// Active prepaid fee lines on active services that have a start date and a fixed cadence. Services marked billing-not-required
// and lines marked included in the fee make nothing.
export async function loadPrepaidFeeLines(tx: ScopedTx): Promise<PrepaidFeeLine[]> {
  const services = await tx.clientService.findMany({
    where: { deletedAt: null, company: { deletedAt: null }, status: "ACTIVE", billingDisposition: { not: "NOT_REQUIRED" } },
    select: { id: true, companyId: true, endDate: true },
  });
  if (services.length === 0) return [];
  const serviceOf = new Map(services.map((service) => [service.id, service]));
  const rows = await tx.clientServiceFeeLine.findMany({
    where: {
      clientServiceId: { in: [...serviceOf.keys()] },
      isActive: true,
      isIncluded: false,
      deletedAt: null,
      billingTiming: "PREPAID",
      billingStartDate: { not: null },
      billingFrequency: { not: "CUSTOM" },
    },
    select: { id: true, clientServiceId: true, billingFrequency: true, billingStartDate: true, amountCents: true, currency: true },
  });
  return rows.map((row) => ({
    id: row.id,
    companyId: serviceOf.get(row.clientServiceId)!.companyId,
    clientServiceId: row.clientServiceId,
    billingFrequency: row.billingFrequency,
    startDayKey: storedDayKey(row.billingStartDate!),
    endDayKey: serviceOf.get(row.clientServiceId)!.endDate ? storedDayKey(serviceOf.get(row.clientServiceId)!.endDate!) : null,
    amountCents: row.amountCents,
    currency: row.currency,
  }));
}
