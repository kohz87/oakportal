// Integer division that rounds halves away from zero. The denominator must be positive.
export function divideRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= BigInt(0)) throw new RangeError("The denominator must be positive.");
  const negative = numerator < BigInt(0);
  const magnitude = negative ? -numerator : numerator;
  const quotient = (magnitude * BigInt(2) + denominator) / (denominator * BigInt(2));
  return negative ? -quotient : quotient;
}
