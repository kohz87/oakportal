import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import type { FinancialLineValues, FinancialValues } from "./build-financial-values";
import type { UpdateFinancialPatch } from "./financial-input-schemas";
import { optionalMoneyCents } from "./optional-money-cents";
import { parseMoneyToCents } from "./parse-money-to-cents";
import { parseQuantity } from "./parse-quantity";

// Merges a person's correction onto the current reading. A field left out keeps its value; lines, when sent, replace the
// old lines. The patch has already been checked by the schema, so the money and quantity text parses.
export function applyFinancialPatch(current: FinancialValues, patch: UpdateFinancialPatch): FinancialValues {
  const day = (text: string | null | undefined, keep: Date | null) =>
    text === undefined ? keep : text === null ? null : dayKeyToDbDate(text);
  const lines: FinancialLineValues[] =
    patch.lines === undefined
      ? current.lines
      : patch.lines.map((line, index) => {
          const amount = parseMoneyToCents(line.amount) ?? BigInt(0);
          return {
            ...(line.id === undefined ? {} : { id: line.id }),
            position: index + 1,
            description: line.description,
            quantity: parseQuantity(line.quantity) ?? "1.0000",
            unitPriceCents: parseMoneyToCents(line.unitPrice) ?? amount,
            amountCents: amount,
          };
        });
  const money = (text: string | null | undefined, keep: bigint | null) =>
    text === undefined ? keep : optionalMoneyCents(text);
  return {
    kind: patch.kind ?? current.kind,
    vendorName: patch.vendorName === undefined ? current.vendorName : patch.vendorName,
    documentNumber: patch.documentNumber === undefined ? current.documentNumber : patch.documentNumber,
    documentDate: day(patch.documentDate, current.documentDate),
    dueDate: day(patch.dueDate, current.dueDate),
    currency: patch.currency === undefined ? current.currency : patch.currency,
    subtotalCents: money(patch.subtotal, current.subtotalCents),
    taxCents: money(patch.tax, current.taxCents),
    totalCents: money(patch.total, current.totalCents),
    lines,
  };
}
