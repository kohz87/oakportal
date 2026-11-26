import type { FinancialValues } from "./build-financial-values";

// The header columns of a reading (everything except the lines).
export function financialHeaderData(values: FinancialValues) {
  return {
    kind: values.kind,
    vendorName: values.vendorName,
    documentNumber: values.documentNumber,
    documentDate: values.documentDate,
    dueDate: values.dueDate,
    currency: values.currency,
    subtotalCents: values.subtotalCents,
    taxCents: values.taxCents,
    totalCents: values.totalCents,
  };
}
