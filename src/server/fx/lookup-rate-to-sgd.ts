import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { loadRateCandidates } from "./load-rate-candidates";
import type { RateCandidate } from "./rate-candidate";
import { pickRate } from "./pick-rate";
import { preferredRateType } from "./preferred-rate-type";
import type { RatePreference } from "./rate-preference";

// The rate that applies to one currency on a day, expressed as currency to SGD.
export async function lookupRateToSgd(
  ctx: Ctx,
  currency: string,
  dayKey: string,
  preference: RatePreference,
): Promise<RateCandidate> {
  const preferred = preferredRateType(preference);
  const candidates = await loadRateCandidates(ctx, currency, dayKey, preferred);
  const picked = pickRate(candidates, dayKey, preferred);
  if (!picked) {
    throw new NotFoundError("No " + currency + " rate on or before " + dayKey + ". Add a manual rate first.");
  }
  return picked;
}
