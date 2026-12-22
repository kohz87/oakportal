import type { Prisma } from "@/generated/prisma/client";

type Dir = "asc" | "desc";

// The database order of the all-rates list: the column asked for, then the list's own order (newest day, currency) and the id, so equal
// values keep one fixed order and no rate repeats or goes missing between pages. The Source column orders by the stored kind (MAS daily,
// MAS monthly, Manual). A rate with no inverse goes last in both directions.
export function rateOrderBy(sort: string | undefined, dir: Dir = "asc"): Prisma.ExchangeRateOrderByWithRelationInput[] {
  const rest: Prisma.ExchangeRateOrderByWithRelationInput[] = [{ rateDate: "desc" }, { sourceCurrency: "asc" }, { id: "asc" }];
  if (sort === "sourceCurrency") return [{ sourceCurrency: dir }, { rateDate: "desc" }, { id: "asc" }];
  if (sort === "rate") return [{ rate: dir }, ...rest];
  if (sort === "inverseRate") return [{ inverseRate: { sort: dir, nulls: "last" } }, ...rest];
  if (sort === "sourceLabel") return [{ rateType: dir }, ...rest];
  if (sort === "rateDayKey") return [{ rateDate: dir }, { sourceCurrency: "asc" }, { id: "asc" }];
  return rest;
}
