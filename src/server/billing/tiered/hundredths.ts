
const HUNDRED = BigInt(100);

// A decimal text ("12.5") as an exact integer count of hundredths (1250n). Callers validate the text first.
export function hundredths(value: string): bigint {
  const [whole = "0", fraction = ""] = value.trim().split(".");
  return BigInt(whole || "0") * HUNDRED + BigInt(fraction.padEnd(2, "0").slice(0, 2) || "0");
}
