import { formatMoneyCents } from "@/lib/time/format";

// "S$1,200.00" from integer cents, or null when there is no amount.
export function moneyTextOrNull(cents: number | null, currency: string | null): string | null {
  if (cents === null) return null;
  return formatMoneyCents(cents, currency ?? "SGD");
}
