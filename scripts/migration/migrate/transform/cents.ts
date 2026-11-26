import { numberToPlain } from "./number-to-plain";

const HUNDRED = BigInt(100);
const ONE = BigInt(1);

// Converts a decimal money amount (a string or number from Postgres) to integer cents, rounding half up at two places.
// Uses string arithmetic so no float ever touches money.
export function decimalToCents(value: unknown): bigint | null {
  if (value === null || value === undefined || value === "") return null;
  const text = typeof value === "number" ? numberToPlain(value) : String(value).trim();
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (!match) throw new Error("Amount is not a decimal number");
  const [, sign, whole, fraction = ""] = match;
  const cents = BigInt(whole) * HUNDRED + BigInt((fraction + "00").slice(0, 2));
  const roundUp = fraction.length > 2 && Number(fraction.charAt(2)) >= 5;
  const magnitude = roundUp ? cents + ONE : cents;
  return sign === "-" ? -magnitude : magnitude;
}
