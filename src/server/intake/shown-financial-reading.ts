// A financial reading as the approver sees it. A field that is undefined was not part of the proposal; null means empty.
// Money is integer cents in text.
export interface ShownFinancialLine {
  description: string;
  quantity: string;
  unitPriceCents: string | null;
  amountCents: string | null;
}

export interface ShownFinancialReading {
  kind?: string | null;
  vendorName?: string | null;
  documentNumber?: string | null;
  documentDate?: string | null;
  dueDate?: string | null;
  currency?: string | null;
  subtotalCents?: string | null;
  taxCents?: string | null;
  totalCents?: string | null;
  lines?: ShownFinancialLine[];
}
