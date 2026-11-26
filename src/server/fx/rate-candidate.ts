import type { ExchangeRateType } from "@/generated/prisma/client";

// One stored rate to SGD that a conversion may use. rateDayKey is "YYYY-MM-DD"; rateScaled is the rate times 1e8.
export type RateCandidate = {
  rateType: ExchangeRateType;
  rateDayKey: string;
  rateScaled: bigint;
};
