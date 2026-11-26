import { ValidationError } from "@/lib/errors";

const AMOUNT_PATTERN = /^\d{1,16}(\.\d{1,2})?$/;

// "220.00" or "220" to integer cents (220000n). Anything else is a validation error.
export function parseAmountCents(text: string): bigint {
  const trimmed = text.trim();
  if (!AMOUNT_PATTERN.test(trimmed)) {
    throw new ValidationError("Enter an amount such as 220.00", { amount: ["Enter an amount such as 220.00"] });
  }
  const [whole, fraction = ""] = trimmed.split(".");
  return BigInt(whole ?? "0") * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
}
