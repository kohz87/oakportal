// Integer cents to "220.00" (no currency prefix). Used for form fields and CSV cells.
export function centsToAmountText(cents: bigint): string {
  const negative = cents < BigInt(0);
  const abs = negative ? -cents : cents;
  const whole = abs / BigInt(100);
  const fraction = (abs % BigInt(100)).toString().padStart(2, "0");
  return (negative ? "-" : "") + whole.toString() + "." + fraction;
}
