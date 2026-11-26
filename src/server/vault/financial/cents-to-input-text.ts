// Integer cents (as text) to what a money box shows: "1234.50", no separators. Null gives an empty box.
export function centsToInputText(cents: string | null): string {
  if (cents === null) return "";
  const value = BigInt(cents);
  const negative = value < BigInt(0);
  const abs = negative ? -value : value;
  const whole = abs / BigInt(100);
  const fraction = abs % BigInt(100);
  return (negative ? "-" : "") + whole.toString() + "." + fraction.toString().padStart(2, "0");
}
