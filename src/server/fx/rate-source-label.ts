import type { ExchangeRateType } from "@/generated/prisma/client";

// The name of a rate's source as shown in the exchange rates table.
export function rateSourceLabel(rateType: ExchangeRateType): string {
  if (rateType === "MAS_DAILY_RATE") return "MAS daily";
  if (rateType === "MAS_MONTHLY_RATE") return "MAS monthly";
  return "Manual";
}
