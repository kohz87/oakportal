const SCALE = 1_000_000n;

export function formatScaled(sum: bigint): string {
  if (sum === 0n) return "0";
  const negative = sum < 0n;
  const abs = negative ? -sum : sum;
  const whole = abs / SCALE;
  const frac = (abs % SCALE).toString().padStart(6, "0").replace(/0+$/, "");
  return (negative ? "-" : "") + whole.toString() + (frac ? "." + frac : "");
}
