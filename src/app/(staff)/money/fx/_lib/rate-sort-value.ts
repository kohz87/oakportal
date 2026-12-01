import type { ExchangeRateDto } from "@/server/fx/to-rate-dto";

// What a rate sorts on under a column key: the numbers as numbers (not text, where "10" would sit before "9"), dates as day keys.
export function rateSortValue(rate: ExchangeRateDto, key: string): unknown {
  if (key === "rate") return Number(rate.rate);
  if (key === "inverseRate") return rate.inverseRate === null ? null : Number(rate.inverseRate);
  return (rate as Record<string, unknown>)[key];
}
