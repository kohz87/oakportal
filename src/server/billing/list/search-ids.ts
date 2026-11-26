import type { ScopedTx } from "../scoped-tx";

export type SearchIds = { companyIds: string[]; serviceIds: string[]; feeLineIds: string[] };

// Ids of companies, services and fee lines whose names match the search text. The occurrence query then matches
// on these ids, so no relation filter is needed.
export async function findSearchIds(tx: ScopedTx, q: string): Promise<SearchIds> {
  const [companies, services, feeLines] = await Promise.all([
    tx.company.findMany({ where: { name: { contains: q, mode: "insensitive" } }, select: { id: true }, take: 500 }),
    tx.clientService.findMany({ where: { serviceName: { contains: q, mode: "insensitive" } }, select: { id: true }, take: 500 }),
    tx.clientServiceFeeLine.findMany({ where: { description: { contains: q, mode: "insensitive" } }, select: { id: true }, take: 500 }),
  ]);
  return {
    companyIds: companies.map((row) => row.id),
    serviceIds: services.map((row) => row.id),
    feeLineIds: feeLines.map((row) => row.id),
  };
}
