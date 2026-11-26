
const HUNDRED = BigInt(100);
const HALF = BigInt(50);

// Hundredths of a unit times a unit price in cents, rounded half up, as hundredths of the currency.
export function unitsCost(unitHundredths: bigint, unitPrice: bigint): bigint {
  return (unitHundredths * unitPrice + HALF) / HUNDRED;
}
