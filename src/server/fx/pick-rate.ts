import type { ExchangeRateType } from "@/generated/prisma/client";
import type { RateCandidate } from "./rate-candidate";

// Chooses the rate for a day, in this order:
// 1. a manual rate for exactly that day;
// 2. the latest rate of the preferred type on or before that day;
// 3. the latest rate of any type on or before that day.
// Candidates are the latest row of each kind (see loadRateCandidates), so the first match in each step wins.
export function pickRate(
  candidates: readonly RateCandidate[],
  dayKey: string,
  preferred: ExchangeRateType,
): RateCandidate | null {
  const manualExact = candidates.find((c) => c.rateType === "MANUAL_RATE" && c.rateDayKey === dayKey);
  if (manualExact) return manualExact;
  const onOrBefore = candidates.filter((c) => c.rateDayKey <= dayKey);
  const latest = (list: readonly RateCandidate[]): RateCandidate | null =>
    list.reduce<RateCandidate | null>((best, c) => (best === null || c.rateDayKey > best.rateDayKey ? c : best), null);
  return latest(onOrBefore.filter((c) => c.rateType === preferred)) ?? latest(onOrBefore);
}
