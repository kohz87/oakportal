import type { Prisma } from "@/generated/prisma/client";
import type { BillingStatusTab } from "../billing-constants";
import type { SearchIds } from "./search-ids";

export type OccurrenceWhereInput = {
  companyId?: string;
  tab?: BillingStatusTab;
  search?: SearchIds | null;
};

const STATUS_BY_TAB = { open: "OPEN", billed: "BILLED", waived: "WAIVED" } as const;

// The where clause for the billing list. A search matches the occurrence's company, service or fee line by id.
export function buildOccurrenceWhere(input: OccurrenceWhereInput): Prisma.BillingOccurrenceWhereInput {
  const where: Prisma.BillingOccurrenceWhereInput = {};
  if (input.companyId) where.companyId = input.companyId;
  if (input.search) {
    const { companyIds, serviceIds, feeLineIds } = input.search;
    where.OR = [
      { companyId: { in: companyIds } },
      { clientServiceId: { in: serviceIds } },
      { feeLineId: { in: feeLineIds } },
    ];
  }
  const tab = input.tab ?? "open";
  if (tab !== "all") where.status = STATUS_BY_TAB[tab];
  return where;
}
