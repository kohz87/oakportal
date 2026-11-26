import { formatMoneyCents } from "@/lib/time/format-money-cents";

// Money for the summary: "Not entered" when there is no amount.
export function formatOptionalMoney(cents: bigint | null): string {
  return cents === null ? "Not entered" : formatMoneyCents(Number(cents));
}
