import { divideRoundHalfUp } from "./divide-round-half-up";
import { RATE_SCALE } from "./rate-scale";

// Amount in cents divided by a rate (SGD to X, given the X to SGD rate), rounded half away from zero.
export function convertCentsByInverse(amountCents: bigint, rateScaled: bigint): bigint {
  if (rateScaled <= BigInt(0)) throw new RangeError("A rate must be positive.");
  return divideRoundHalfUp(amountCents * RATE_SCALE, rateScaled);
}
