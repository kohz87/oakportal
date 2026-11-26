import type { LiveTotals } from "./compute-live-totals";

// Keys of the lines whose entered amount differs from quantity times unit price (beyond a cent).
export function mismatchKeys(totals: LiveTotals): string[] {
  return totals.lines
    .filter((line) => line.expectedCents !== null && line.amountCents !== null && line.expectedCents !== line.amountCents)
    .map((line) => line.key);
}
