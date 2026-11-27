import type { FinancialKind } from "@/server/vault/financial/financial-types";

// The review form's working copy. Money and quantities are the text the person typed.
export interface DraftLine {
  key: string;
  // The id of the stored line this one was loaded from; absent for a line added in the form.
  storedId?: string;

  description: string;
  quantity: string;
  unitPrice: string;
  amount: string;
}

export interface FinancialDraft {
  kind: FinancialKind;
  vendorName: string;
  documentNumber: string;
  documentDate: string;
  dueDate: string;
  currency: string;
  subtotal: string;
  tax: string;
  total: string;
  lines: DraftLine[];
}
