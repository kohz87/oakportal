// Turns an amount typed in dollars ("100000", "1,250.50") into a digit string of cents ("10000000", "125050").
// Text that is not an amount with at most two decimals is returned as typed, so the service rejects it.
export function dollarsToCents(text: string): string {
  const clean = text.replace(/[,\s]/g, "");
  const match = /^(\d{1,17})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return text;
  const cents = match[1] + (match[2] ?? "").padEnd(2, "0");
  return cents.replace(/^0+(?=\d)/, "");
}
