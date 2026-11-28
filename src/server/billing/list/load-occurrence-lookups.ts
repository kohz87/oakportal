import type { ScopedTx } from "@/lib/db/scoped-types";
import type { OccurrenceRow } from "./occurrence-include";

export type OccurrenceLookups = {
  companies: Map<string, { name: string }>;
  services: Map<string, { serviceName: string; familyName: string }>;
  feeLines: Map<string, { description: string; billingTiming: "PREPAID" | "POSTPAID"; tieredPricing: unknown }>;
};

// Names and fee terms for a page of occurrences, read with one scalar query per table.
export async function loadOccurrenceLookups(tx: ScopedTx, rows: readonly OccurrenceRow[]): Promise<OccurrenceLookups> {
  const companyIds = [...new Set(rows.map((row) => row.companyId))];
  const serviceIds = [...new Set(rows.map((row) => row.clientServiceId))];
  const feeLineIds = [...new Set(rows.map((row) => row.feeLineId))];
  const [companies, services, feeLines] = await Promise.all([
    tx.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }),
    tx.clientService.findMany({ where: { id: { in: serviceIds } }, select: { id: true, serviceName: true, familyName: true } }),
    tx.clientServiceFeeLine.findMany({
      where: { id: { in: feeLineIds } },
      select: { id: true, description: true, billingTiming: true, tieredPricing: true },
    }),
  ]);
  return {
    companies: new Map(companies.map((row) => [row.id, { name: row.name }])),
    services: new Map(services.map((row) => [row.id, { serviceName: row.serviceName, familyName: row.familyName }])),
    feeLines: new Map(feeLines.map((row) => [row.id, { description: row.description, billingTiming: row.billingTiming, tieredPricing: row.tieredPricing }])),
  };
}
