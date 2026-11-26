import type { FinancialValues } from "./build-financial-values";

// A reading with nothing on it yet, for a document a person enters by hand.
export function blankFinancialValues(): FinancialValues {
  return {
    kind: "INVOICE",
    vendorName: null,
    documentNumber: null,
    documentDate: null,
    dueDate: null,
    currency: null,
    subtotalCents: null,
    taxCents: null,
    totalCents: null,
    lines: [],
  };
}
