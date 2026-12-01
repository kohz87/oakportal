import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildRateWhere } from "./build-rate-where";
import { listRatesSchema } from "./schemas";

// How many rates match the filters, and how many currencies they cover (the size of the latest-per-currency view). The view is not part of the filter.
export async function countRates(ctx: Ctx, input: unknown = {}): Promise<{ all: number; latest: number }> {
  const filters = parseOrThrow(listRatesSchema, input);
  await requirePermission(ctx, "fx", "read");
  const where = buildRateWhere(filters);
  const db = getScopedDb(ctx);
  const [all, currencies] = await Promise.all([db.exchangeRate.count({ where }), db.exchangeRate.groupBy({ by: ["sourceCurrency"], where })]);
  return { all, latest: currencies.length };
}
