import type { FinancialValues } from "./build-financial-values";
import type { FinancialRowInput } from "./to-financial-view";

// The stored reading in the same shape the builders use, so a correction can be merged onto it.
export function financialValuesFromRow(row: FinancialRowInput): FinancialValues {
  return {
    kind: row.kind,
    vendorName: row.vendorName,
    documentNumber: row.documentNumber,
    documentDate: row.documentDate,
    dueDate: row.dueDate,
    currency: row.currency,
    subtotalCents: row.subtotalCents,
    taxCents: row.taxCents,
    totalCents: row.totalCents,
    lines: [...row.lines]
      .sort((a, b) => a.position - b.position)
      .map((line) => ({
        id: line.id,
        position: line.position,
        description: line.description,
        quantity: line.quantity.toString(),
        unitPriceCents: line.unitPriceCents,
        amountCents: line.amountCents,
      })),
  };
}
