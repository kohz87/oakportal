import type { ScopedTx } from "../scoped-tx";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

export type PrepaidFeeLine = {
  id: string;
  companyId: string;
  clientServiceId: string;
  billingFrequency: "MONTHLY" | "QUARTERLY" | "SEMI_ANNUALLY" | "ANNUALLY" | "ONE_TIME" | "CUSTOM";
  startDayKey: string;
  amountCents: bigint;
  currency: string;
};

// Active prepaid fee lines on active services that have a start date and a fixed cadence.
export async function loadPrepaidFeeLines(tx: ScopedTx): Promise<PrepaidFeeLine[]> {
  const services = await tx.clientService.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    select: { id: true, companyId: true },
  });
  if (services.length === 0) return [];
  const companyOf = new Map(services.map((service) => [service.id, service.companyId]));
  const rows = await tx.clientServiceFeeLine.findMany({
    where: {
      clientServiceId: { in: [...companyOf.keys()] },
      isActive: true,
      deletedAt: null,
      billingTiming: "PREPAID",
      billingStartDate: { not: null },
      billingFrequency: { not: "CUSTOM" },
    },
    select: { id: true, clientServiceId: true, billingFrequency: true, billingStartDate: true, amountCents: true, currency: true },
  });
  return rows.map((row) => ({
    id: row.id,
    companyId: companyOf.get(row.clientServiceId)!,
    clientServiceId: row.clientServiceId,
    billingFrequency: row.billingFrequency,
    startDayKey: storedDayKey(row.billingStartDate!),
    amountCents: row.amountCents,
    currency: row.currency,
  }));
}
