import type { ExchangeRateType } from "@/generated/prisma/client";
import type { RatePreference } from "./rate-preference";

// The stored rate type a preference reads from.
export function preferredRateType(preference: RatePreference): ExchangeRateType {
  return preference === "MAS_DAILY" ? "MAS_DAILY_RATE" : "MAS_MONTHLY_RATE";
}
