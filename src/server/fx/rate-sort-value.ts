import { ExchangeRateType } from "@/generated/prisma/enums";
import { rateSourceLabel } from "@/server/fx/rate-source-label";
import type { ExchangeRateDto } from "@/server/fx/to-rate-dto";

const SOURCE_ORDER: readonly string[] = [ExchangeRateType.MAS_DAILY_RATE, ExchangeRateType.MAS_MONTHLY_RATE, ExchangeRateType.MANUAL_RATE].map(rateSourceLabel);

// What a rate sorts on under a column key: the numbers as numbers (not text, where "10" would sit before "9"), dates as day keys.
export function rateSortValue(rate: ExchangeRateDto, key: string): unknown {
  if (key === "rate") return Number(rate.rate);
  if (key === "inverseRate") return rate.inverseRate === null ? null : Number(rate.inverseRate);
  // As the database orders the stored kinds in the All view (rateOrderBy): MAS daily, MAS monthly, Manual.
  if (key === "sourceLabel") return SOURCE_ORDER.indexOf(rate.sourceLabel);
  return (rate as Record<string, unknown>)[key];
}
