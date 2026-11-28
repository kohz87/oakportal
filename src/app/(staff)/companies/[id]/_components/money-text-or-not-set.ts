import { formatMoneyCents } from "@/lib/time/format-money-cents";

// Stored cents (a BigInt string from the service) to "S$1,200.00". Missing values read "Not set".
export function moneyTextOrNotSet(cents: string | number | null | undefined, currency: string | null | undefined = "SGD"): string {
  if (cents === null || cents === undefined || cents === "") return "Not set";
  return formatMoneyCents(Number(cents), currency ?? "SGD");
}
