import type { ExchangeRateDto } from "./to-rate-dto";

// Manual rates win a tie on the same day (they are typed in on purpose), then daily MAS, then monthly MAS.
const PRIORITY: Record<ExchangeRateDto["rateType"], number> = { MANUAL_RATE: 0, MAS_DAILY_RATE: 1, MAS_MONTHLY_RATE: 2 };

// One rate per currency: the one with the newest rate date, in currency order.
export function latestRatePerCurrency(rates: readonly ExchangeRateDto[]): ExchangeRateDto[] {
  const best = new Map<string, ExchangeRateDto>();
  for (const rate of rates) {
    const current = best.get(rate.sourceCurrency);
    const better =
      !current ||
      rate.rateDayKey > current.rateDayKey ||
      (rate.rateDayKey === current.rateDayKey && PRIORITY[rate.rateType] < PRIORITY[current.rateType]);
    if (better) best.set(rate.sourceCurrency, rate);
  }
  return [...best.values()].sort((a, b) => a.sourceCurrency.localeCompare(b.sourceCurrency));
}
