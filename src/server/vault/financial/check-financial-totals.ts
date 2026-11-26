import { LINE_TOLERANCE_CENTS } from "./financial-constants";
import type { FinancialFlag } from "./financial-types";
import { lineAmountCents } from "./line-amount-cents";
import { sumCents } from "./sum-cents";

export interface TotalsCheckLine {
  position: number;
  quantity: string;
  unitPriceCents: bigint;
  amountCents: bigint;
}

export interface TotalsCheckInput {
  lines: TotalsCheckLine[];
  subtotalCents: bigint | null;
  taxCents: bigint | null;
  totalCents: bigint | null;
}

// Reports where the numbers do not agree: a line amount against quantity times unit price (within a cent), the lines
// against the subtotal (or, with no subtotal, lines plus tax against the total), and the total against subtotal plus tax (a missing tax counts as zero). Empty when all agree.
export function checkFinancialTotals(input: TotalsCheckInput): FinancialFlag[] {
  const flags: FinancialFlag[] = [];
  for (const line of input.lines) {
    const expected = lineAmountCents(line.quantity, line.unitPriceCents);
    if (expected === null) continue;
    const difference = line.amountCents - expected;
    const size = difference < BigInt(0) ? -difference : difference;
    if (size > LINE_TOLERANCE_CENTS) {
      flags.push({ code: "LINE_AMOUNT_MISMATCH", position: line.position, differenceCents: difference.toString() });
    }
  }
  if (input.lines.length > 0 && input.subtotalCents !== null) {
    const difference = sumCents(input.lines.map((line) => line.amountCents)) - input.subtotalCents;
    if (difference !== BigInt(0)) {
      flags.push({ code: "LINES_NOT_SUBTOTAL", position: null, differenceCents: difference.toString() });
    }
  }
  if (input.lines.length > 0 && input.subtotalCents === null && input.totalCents !== null) {
    // No subtotal printed (common on receipts): the lines plus tax must make the total.
    const difference = sumCents(input.lines.map((line) => line.amountCents)) + (input.taxCents ?? BigInt(0)) - input.totalCents;
    if (difference !== BigInt(0)) {
      flags.push({ code: "LINES_NOT_TOTAL", position: null, differenceCents: difference.toString() });
    }
  }
  if (input.subtotalCents !== null && input.totalCents !== null) {
    const difference = input.totalCents - (input.subtotalCents + (input.taxCents ?? BigInt(0)));
    if (difference !== BigInt(0)) {
      flags.push({ code: "TOTAL_MISMATCH", position: null, differenceCents: difference.toString() });
    }
  }
  return flags;
}
