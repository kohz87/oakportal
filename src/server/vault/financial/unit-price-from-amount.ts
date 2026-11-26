import { parseQuantity } from "./parse-quantity";

// The unit price of a line whose unit price was not printed: the amount divided by the quantity (rounded to the cent),
// so the quantity-times-price check does not raise a false finding. A quantity of one, or one that cannot be divided
// by, leaves the amount as the unit price.
export function unitPriceFromAmount(amountCents: bigint, quantity: string): bigint {
  const normalized = parseQuantity(quantity);
  if (normalized === null) return amountCents;
  const negative = normalized.startsWith("-");
  const scaled = BigInt(normalized.replace("-", "").replace(".", ""));
  if (scaled === BigInt(0) || scaled === BigInt(10000)) return amountCents;
  const amountNegative = amountCents < BigInt(0);
  const amountAbs = amountNegative ? -amountCents : amountCents;
  const rounded = (amountAbs * BigInt(10000) + scaled / BigInt(2)) / scaled;
  return negative !== amountNegative ? -rounded : rounded;
}
