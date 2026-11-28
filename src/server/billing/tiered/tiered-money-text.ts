
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { parseAmountCents } from "../parse-amount-cents";

// A two-decimal amount text as money with its currency ("S$220.00").
export function tieredMoneyText(amount: string, currency: string): string {
  return formatMoneyCents(Number(parseAmountCents(amount)), currency);
}
