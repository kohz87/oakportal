const MASK = "••••";

// Builds the display mask from the stored prefix (first character) and last four characters: S••••421D.
// No prefix means a short number, so only the last four show. Fewer than four characters show no digits.
export function maskIdNumber(prefix: string | null | undefined, last4: string | null | undefined): string | null {
  if (!last4) return null;
  if (last4.length < 4) return MASK;
  return (prefix ?? "") + MASK + last4;
}
