import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listRatesSchema } from "./schemas";
import { toRateDto, type ExchangeRateDto } from "./to-rate-dto";

const LIST_LIMIT = 500;

// Rates to SGD, newest first. Filters: currency, source group and a rate-date range.
export async function listRates(ctx: Ctx, input: unknown = {}): Promise<ExchangeRateDto[]> {
  const filters = parseOrThrow(listRatesSchema, input);
  await requirePermission(ctx, "fx", "read");
  const where: Prisma.ExchangeRateWhereInput = {};
  if (filters.currency) where.sourceCurrency = filters.currency;
  if (filters.source === "MANUAL") where.rateType = "MANUAL_RATE";
  if (filters.source === "MAS_DAILY") where.rateType = "MAS_DAILY_RATE";
  if (filters.source === "MAS_MONTHLY") where.rateType = "MAS_MONTHLY_RATE";
  if (filters.from || filters.to) {
    where.rateDate = {
      ...(filters.from ? { gte: dayKeyToDbDate(filters.from) } : {}),
      ...(filters.to ? { lte: dayKeyToDbDate(filters.to) } : {}),
    };
  }
  const rows = await getScopedDb(ctx).exchangeRate.findMany({
    where,
    orderBy: [{ rateDate: "desc" }, { sourceCurrency: "asc" }],
    take: LIST_LIMIT,
  });
  return rows.map(toRateDto);
}
