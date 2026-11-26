import { checkFinancialTotals } from "@/server/vault/financial/check-financial-totals";
import { lineAmountCents } from "@/server/vault/financial/line-amount-cents";
import { parseMoneyToCents } from "@/server/vault/financial/parse-money-to-cents";
import { sumCents } from "@/server/vault/financial/sum-cents";
import type { FinancialFlag } from "@/server/vault/financial/financial-types";
import type { FinancialDraft } from "./financial-draft";

export interface LiveLineTotal {
  key: string;
  // The amount the quantity and unit price give, or null when they cannot be read yet.
  expectedCents: bigint | null;
  amountCents: bigint | null;
}

export interface LiveTotals {
  linesCents: bigint;
  subtotalCents: bigint | null;
  taxCents: bigint | null;
  totalCents: bigint | null;
  flags: FinancialFlag[];
  lines: LiveLineTotal[];
}

// Totals as the person types them, using the same check the server runs. A text that is not an amount counts as empty.
export function computeLiveTotals(draft: FinancialDraft): LiveTotals {
  const money = (text: string) => (text.trim() === "" ? null : parseMoneyToCents(text));
  const rows = draft.lines.map((line, index) => ({
    key: line.key,
    position: index + 1,
    quantity: line.quantity.trim() === "" ? "1" : line.quantity.trim(),
    unit: money(line.unitPrice),
    amount: money(line.amount),
  }));
  const withExpected = rows.map((row) => ({
    ...row,
    expected: row.unit === null ? null : lineAmountCents(row.quantity, row.unit),
  }));
  const subtotalCents = money(draft.subtotal);
  const taxCents = money(draft.tax);
  const totalCents = money(draft.total);
  const flags = checkFinancialTotals({
    lines: rows
      .filter((row) => row.amount !== null && row.unit !== null)
      .map((row) => ({
        position: row.position,
        quantity: row.quantity,
        unitPriceCents: row.unit ?? BigInt(0),
        amountCents: row.amount ?? BigInt(0),
      })),
    subtotalCents,
    taxCents,
    totalCents,
  });
  return {
    linesCents: sumCents(rows.map((row) => row.amount ?? BigInt(0))),
    subtotalCents,
    taxCents,
    totalCents,
    flags,
    lines: withExpected.map((row) => ({ key: row.key, expectedCents: row.expected, amountCents: row.amount })),
  };
}
