import type { Prisma } from "@/generated/prisma/client";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { rateTypesMatching } from "./rate-types-matching";

type RateWhereInput = { q?: string; currency?: string; source?: "ALL" | "MANUAL" | "MAS_DAILY" | "MAS_MONTHLY"; from?: string; to?: string };

// The where clause for the exchange rates list: currency, source group, rate-date range, and the search text (currency code or source name).
export function buildRateWhere(filters: RateWhereInput): Prisma.ExchangeRateWhereInput {
  const and: Prisma.ExchangeRateWhereInput[] = [];
  const where: Prisma.ExchangeRateWhereInput = { AND: and };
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
  const text = filters.q?.trim();
  if (text) {
    const types = rateTypesMatching(text);
    and.push({ OR: [{ sourceCurrency: { contains: text.toUpperCase() } }, ...(types.length ? [{ rateType: { in: types } }] : [])] });
  }
  return where;
}
