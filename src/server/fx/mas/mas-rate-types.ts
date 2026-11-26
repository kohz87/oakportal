import type { ExchangeRateType } from "@/generated/prisma/client";

// One rate read from a MAS response, ready to store. rate is the SGD value of one unit of the currency, scaled by 1e8.
export type ParsedMasRate = {
  sourceCurrency: string;
  rateDayKey: string;
  rateType: Extract<ExchangeRateType, "MAS_DAILY_RATE" | "MAS_MONTHLY_RATE">;
  rateScaled: bigint;
  isPreliminary: boolean;
};
