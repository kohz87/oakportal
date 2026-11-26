const HUNDRED = BigInt(100);

// Hundredths back to two-decimal text ("1250n" to "12.50").
export function hundredthsToText(value: bigint): string {
  const whole = value / HUNDRED;
  const fraction = (value % HUNDRED).toString().padStart(2, "0");
  return whole.toString() + "." + fraction;
}
