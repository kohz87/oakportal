import { csvCell } from "./csv-cell";

export const BILLING_CSV_HEADERS = [
  "Company",
  "Service",
  "Fee line",
  "Period",
  "Expected date",
  "Amount",
  "Currency",
  "Status",
  "Status code",
  "Billed date",
  "Invoice reference",
] as const;

export type BillingCsvRow = {
  company: string;
  service: string;
  feeLine: string;
  period: string;
  expectedDate: string;
  amount: string;
  currency: string;
  status: string;
  // The stored status (OPEN, BILLED, WAIVED, CANCELLED), for filtering; "status" is the screen wording.
  statusCode: string;
  billedDate: string;
  invoiceReference: string;
};

// The billing view as CSV text with a header row. Rows are in the order given.
export function buildBillingCsv(rows: readonly BillingCsvRow[]): string {
  const lines = [BILLING_CSV_HEADERS.map((h) => csvCell(h)).join(",")];
  for (const row of rows) {
    lines.push([
      row.company,
      row.service,
      row.feeLine,
      row.period,
      row.expectedDate,
      row.amount,
      row.currency,
      row.status,
      row.statusCode,
      row.billedDate,
      row.invoiceReference,
    ].map((cell) => csvCell(cell)).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
