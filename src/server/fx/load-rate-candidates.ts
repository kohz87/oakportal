import type { ExchangeRateType } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { getScopedDb } from "@/lib/db/scoped";
import { rateTextToScaled } from "./rate-text-to-scaled";
import type { RateCandidate } from "./rate-candidate";

// The rows a lookup can use for one currency on a day: a manual rate for that day, the latest rate of the
// preferred type, and the latest rate of any type, all on or before the day. Three cheap queries, not a scan.
export async function loadRateCandidates(
  ctx: Ctx,
  currency: string,
  dayKey: string,
  preferred: ExchangeRateType,
): Promise<RateCandidate[]> {
  const db = getScopedDb(ctx);
  const dayDate = dayKeyToDbDate(dayKey);
  const base = { sourceCurrency: currency, targetCurrency: "SGD" };
  const [manualExact, preferredLatest, anyLatest] = await Promise.all([
    db.exchangeRate.findFirst({ where: { ...base, rateType: "MANUAL_RATE", rateDate: dayDate } }),
    db.exchangeRate.findFirst({ where: { ...base, rateType: preferred, rateDate: { lte: dayDate } }, orderBy: { rateDate: "desc" } }),
    db.exchangeRate.findFirst({ where: { ...base, rateDate: { lte: dayDate } }, orderBy: [{ rateDate: "desc" }, { rateType: "asc" }] }),
  ]);
  const rows = [manualExact, preferredLatest, anyLatest].filter((row) => row !== null);
  return rows.map((row) => ({
    rateType: row.rateType,
    rateDayKey: storedDayKey(row.rateDate),
    rateScaled: rateTextToScaled(row.rate.toFixed(8)),
  }));
}
