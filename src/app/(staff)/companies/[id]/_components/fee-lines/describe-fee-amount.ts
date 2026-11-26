import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { parseAmountCents } from "@/server/billing/parse-amount-cents";
import type { FeeLineListRow } from "./fee-line-types";

// "Included" for a fee included at no charge; otherwise the amount in the fee's currency.
export function describeFeeAmount(line: FeeLineListRow): string {
  if (line.isIncluded) return "Included";
  return formatMoneyCents(Number(parseAmountCents(line.amount)), line.currency);
}
