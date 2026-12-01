import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildRateWhere } from "./build-rate-where";
import { latestRatePerCurrency } from "./latest-rate-per-currency";
import { listRatesSchema } from "./schemas";
import { toRateDto, type ExchangeRateDto } from "./to-rate-dto";

export const RATES_LIST_LIMIT = 500;

// Rates to SGD, newest first. Filters: search text (currency or source), currency, source group and a rate-date range. With view "latest"
// it is the newest rate of each currency within those filters, worked out in the database, not from the capped list.
export async function listRates(ctx: Ctx, input: unknown = {}): Promise<ExchangeRateDto[]> {
  const filters = parseOrThrow(listRatesSchema, input);
  await requirePermission(ctx, "fx", "read");
  const where = buildRateWhere(filters);
  const db = getScopedDb(ctx);
  if (filters.view === "latest") {
    const newest = await db.exchangeRate.groupBy({ by: ["sourceCurrency"], where, _max: { rateDate: true } });
    if (newest.length === 0) return [];
    const rows = await db.exchangeRate.findMany({
      where: { AND: [where, { OR: newest.map((group) => ({ sourceCurrency: group.sourceCurrency, rateDate: group._max.rateDate! })) }] },
    });
    return latestRatePerCurrency(rows.map(toRateDto));
  }
  const rows = await db.exchangeRate.findMany({ where, orderBy: [{ rateDate: "desc" }, { sourceCurrency: "asc" }], take: RATES_LIST_LIMIT });
  return rows.map(toRateDto);
}
