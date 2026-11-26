import { parseQuantity } from "./parse-quantity";

// Amount of one line: quantity times unit price, in cents, rounded half away from zero. Null when the quantity is invalid.
export function lineAmountCents(quantity: string, unitPriceCents: bigint): bigint | null {
  const normalized = parseQuantity(quantity);
  if (normalized === null) return null;
  const quantityNegative = normalized.startsWith("-");
  const scaled = BigInt(normalized.replace("-", "").replace(".", ""));
  const unitNegative = unitPriceCents < BigInt(0);
  const unitAbs = unitNegative ? -unitPriceCents : unitPriceCents;
  const product = scaled * unitAbs;
  const scale = BigInt(10000);
  const rounded = (product + scale / BigInt(2)) / scale;
  const negative = quantityNegative !== unitNegative;
  return negative && rounded !== BigInt(0) ? -rounded : rounded;
}
