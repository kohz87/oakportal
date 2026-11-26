import { MAX_MONEY_DIGITS } from "./parse-money-to-cents";
import { parseQuantity } from "./parse-quantity";

// The largest amount in cents, the same limit as a typed amount (12 whole digits).
const LARGEST_CENTS = BigInt(10) ** BigInt(MAX_MONEY_DIGITS + 2) - BigInt(1);

// Amount of one line: quantity times unit price, in cents, rounded half away from zero. Null when the quantity is invalid or the result is over 12 whole digits.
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
  if (rounded > LARGEST_CENTS) return null;
  const negative = quantityNegative !== unitNegative;
  return negative && rounded !== BigInt(0) ? -rounded : rounded;
}
