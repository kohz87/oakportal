import { formatMoneyCents } from "@/lib/time/format-money-cents";
import type { FinancialFlag } from "./financial-types";

// A plain sentence for one totals finding, with the difference in money.
export function flagLabel(flag: FinancialFlag): string {
  const difference = formatMoneyCents(Number(flag.differenceCents));
  switch (flag.code) {
    case "LINE_AMOUNT_MISMATCH":
      return "Line " + (flag.position ?? "") + " amount is " + difference + " away from quantity times unit price.";
    case "LINES_NOT_SUBTOTAL":
      return "The lines differ from the subtotal by " + difference + ".";
    case "LINES_NOT_TOTAL":
      return "The lines plus tax differ from the total by " + difference + ".";
    case "TOTAL_MISMATCH":
      return "The total differs from subtotal plus tax by " + difference + ". If tax is already included in the prices, the subtotal and total should match and tax can be left blank.";
  }
}
