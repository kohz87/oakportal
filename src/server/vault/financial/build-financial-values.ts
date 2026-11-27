import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import type { AiFinancialReading } from "./ai-reply-schema";
import type { FinancialKind } from "./financial-types";
import { lineAmountCents } from "./line-amount-cents";
import { optionalMoneyCents } from "./optional-money-cents";
import { parseQuantity } from "./parse-quantity";
import { unitPriceFromAmount } from "./unit-price-from-amount";

export interface FinancialLineValues {
  // The stored line's id. Set only on lines read back from the database (a patch matches its lines to these by id).
  id?: string;
  position: number;
  description: string;
  quantity: string;
  unitPriceCents: bigint;
  amountCents: bigint;
}

export interface FinancialValues {
  kind: FinancialKind;
  vendorName: string | null;
  documentNumber: string | null;
  documentDate: Date | null;
  dueDate: Date | null;
  currency: string | null;
  subtotalCents: bigint | null;
  taxCents: bigint | null;
  totalCents: bigint | null;
  lines: FinancialLineValues[];
}

// Turns a checked model reply into database values: cents, decimal quantities and UTC-midnight dates. A line with no
// amount gets quantity times unit price; a line with no unit price gets its amount divided by the quantity.
export function buildFinancialValues(reading: AiFinancialReading): FinancialValues {
  const lines = reading.lines.map((line, index): FinancialLineValues => {
    const quantity = parseQuantity(line.quantity ?? "1") ?? "1.0000";
    const unit = optionalMoneyCents(line.unitPrice);
    const amount = optionalMoneyCents(line.amount) ?? lineAmountCents(quantity, unit ?? BigInt(0)) ?? BigInt(0);
    return {
      position: index + 1,
      description: line.description,
      quantity,
      unitPriceCents: unit ?? unitPriceFromAmount(amount, quantity),
      amountCents: amount,
    };
  });
  return {
    kind: reading.kind === "BILL" || reading.kind === "RECEIPT" ? reading.kind : "INVOICE",
    vendorName: reading.vendorName || null,
    documentNumber: reading.documentNumber || null,
    documentDate: reading.documentDate ? dayKeyToDbDate(reading.documentDate) : null,
    dueDate: reading.dueDate ? dayKeyToDbDate(reading.dueDate) : null,
    currency: reading.currency ?? null,
    subtotalCents: optionalMoneyCents(reading.subtotal),
    taxCents: optionalMoneyCents(reading.tax),
    totalCents: optionalMoneyCents(reading.total),
    lines,
  };
}
