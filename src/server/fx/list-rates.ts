import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildRateWhere } from "./build-rate-where";
import { latestRatePerCurrency } from "./latest-rate-per-currency";
import { rateOrderBy } from "./rate-order-by";
import { rateSortValue } from "./rate-sort-value";
import { listRatesSchema } from "./schemas";
import { toRateDto, type ExchangeRateDto } from "./to-rate-dto";

export const RATES_PAGE_SIZE = 50;

// One page (page, from 1; pageSize, 50 unless set) of the rates to SGD, newest first or in the column order asked for (sort, dir). Filters:
// search text (currency or source), currency, source group and a rate-date range. With view "latest" it is the newest rate of each currency
// within those filters, worked out in the database; that short list is sorted whole, then cut. countRates gives the totals for the pager.
export async function listRates(ctx: Ctx, input: unknown = {}): Promise<ExchangeRateDto[]> {
  const filters = parseOrThrow(listRatesSchema, input);
  await requirePermission(ctx, "fx", "read");
  const where = buildRateWhere(filters);
  const db = getScopedDb(ctx);
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? RATES_PAGE_SIZE;
  if (filters.view === "latest") {
    const newest = await db.exchangeRate.groupBy({ by: ["sourceCurrency"], where, _max: { rateDate: true } });
    if (newest.length === 0) return [];
    const rows = await db.exchangeRate.findMany({
      where: { AND: [where, { OR: newest.map((group) => ({ sourceCurrency: group.sourceCurrency, rateDate: group._max.rateDate! })) }] },
    });
    const sort = filters.sort ? { key: filters.sort, dir: filters.dir ?? "asc" } : undefined;
    return paginateRows(sortRows(latestRatePerCurrency(rows.map(toRateDto)), sort, rateSortValue), page, pageSize);
  }
  const rows = await db.exchangeRate.findMany({ where, orderBy: rateOrderBy(filters.sort, filters.dir), skip: (page - 1) * pageSize, take: pageSize });
  return rows.map(toRateDto);
}
