import type { Prisma } from "@/generated/prisma/client";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import type { BillingStatusTab } from "../billing-constants";
import type { SearchIds } from "./search-ids";
import { timingDateFilter } from "./timing-date-filter";

export type OccurrenceWhereInput = {
  companyId?: string;
  tab?: BillingStatusTab;
  search?: SearchIds | null;
  // Expected-date range, inclusive day keys.
  from?: string;
  to?: string;
  // Ids of the client services in the chosen service family.
  familyServiceIds?: string[] | null;
  todayDayKey: string;
};

const STATUS_BY_TAB = {
  open: "OPEN",
  upcoming: "OPEN",
  due: "OPEN",
  overdue: "OPEN",
  billed: "BILLED",
  waived: "WAIVED",
  cancelled: "CANCELLED",
} as const;

// The where clause for the billing list. A search matches the occurrence's company, service or fee line by id. The
// tab's date rule and the date range both apply to the expected date, so they combine with AND.
export function buildOccurrenceWhere(input: OccurrenceWhereInput): Prisma.BillingOccurrenceWhereInput {
  const and: Prisma.BillingOccurrenceWhereInput[] = [];
  const where: Prisma.BillingOccurrenceWhereInput = { AND: and };
  where.company = { deletedAt: null };
  if (input.companyId) where.companyId = input.companyId;
  if (input.familyServiceIds) and.push({ clientServiceId: { in: input.familyServiceIds } });
  if (input.search) {
    const { companyIds, serviceIds, feeLineIds } = input.search;
    and.push({
      OR: [{ companyId: { in: companyIds } }, { clientServiceId: { in: serviceIds } }, { feeLineId: { in: feeLineIds } }],
    });
  }
  const tab = input.tab ?? "open";
  if (tab !== "all") where.status = STATUS_BY_TAB[tab];
  const slice = timingDateFilter(tab, input.todayDayKey);
  if (slice) and.push({ operativeExpectedDate: slice });
  if (input.from || input.to) {
    and.push({
      operativeExpectedDate: {
        ...(input.from ? { gte: dayKeyToDbDate(input.from) } : {}),
        ...(input.to ? { lte: dayKeyToDbDate(input.to) } : {}),
      },
    });
  }
  return where;
}
