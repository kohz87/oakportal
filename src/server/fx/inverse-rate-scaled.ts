import { divideRoundHalfUp } from "./divide-round-half-up";
import { RATE_SCALE } from "./rate-scale";

// The inverse of a scaled rate: 1 / rate, still scaled by 1e8, rounded half away from zero.
export function inverseRateScaled(rateScaled: bigint): bigint {
  if (rateScaled <= BigInt(0)) throw new RangeError("A rate must be positive.");
  return divideRoundHalfUp(RATE_SCALE * RATE_SCALE, rateScaled);
}
