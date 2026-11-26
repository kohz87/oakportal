import { divideRoundHalfUp } from "./divide-round-half-up";
import { RATE_SCALE } from "./rate-scale";

// Amount in cents multiplied by a rate (X to SGD), rounded half away from zero to whole cents.
export function convertCentsByRate(amountCents: bigint, rateScaled: bigint): bigint {
  return divideRoundHalfUp(amountCents * rateScaled, RATE_SCALE);
}
