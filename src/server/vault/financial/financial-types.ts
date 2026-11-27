// Types shared by the financial services and the review screen. This file has no runtime code, so client components may import it.
export type FinancialKind = "INVOICE" | "RECEIPT" | "BILL";
export type FinancialReviewStatus = "EXTRACTED" | "IN_REVIEW" | "APPROVED";

export interface FinancialFlag {
  code: "LINE_AMOUNT_MISMATCH" | "LINES_NOT_SUBTOTAL" | "LINES_NOT_TOTAL" | "TOTAL_MISMATCH";
  // Line position for LINE_AMOUNT_MISMATCH; null for the totals.
  position: number | null;
  differenceCents: string;
}

// Money is sent as integer cents in text, so no value loses precision on the way to the browser.
export interface FinancialLineView {
  id: string;
  position: number;
  description: string;
  quantity: string;
  unitPriceCents: string;
  amountCents: string;
}

export interface FinancialView {
  documentId: string;
  kind: FinancialKind;
  reviewStatus: FinancialReviewStatus;
  vendorName: string | null;
  documentNumber: string | null;
  documentDate: string | null;
  dueDate: string | null;
  currency: string | null;
  subtotalCents: string | null;
  taxCents: string | null;
  totalCents: string | null;
  flags: FinancialFlag[];
  lines: FinancialLineView[];
  model: string | null;
  approvedByName: string | null;
  approvedAt: string | null;
  // When the reading last changed (ISO). A save or an approval sends it back, and is refused if the reading changed since.
  updatedAt: string;
}

// One line as typed in the review form. Money fields are text such as "1,234.50".
export interface FinancialLineInput {
  // The id of the stored line this one was loaded from; absent for a new line. It lets a save put a masked ID number back.
  id?: string;
  description: string;
  quantity: string;
  unitPrice: string;
  amount: string;
}

// What the review form sends. A field left out is not changed.
export interface UpdateFinancialInput {
  documentId: string;
  kind?: FinancialKind;
  vendorName?: string | null;
  documentNumber?: string | null;
  documentDate?: string | null;
  dueDate?: string | null;
  currency?: string | null;
  subtotal?: string | null;
  tax?: string | null;
  total?: string | null;
  lines?: FinancialLineInput[];
  // The updatedAt of the reading this form was loaded from; null when there was no reading yet.
  expectedUpdatedAt?: string | null;
}

// Result of a server action on the financial reading. Messages are short and safe to show.
export type FinancialActionResult =
  | { ok: true; message: string; updatedAt?: string }
  | { ok: false; message: string };

export interface FinancialModelOptions {
  models: string[];
  defaultModel: string | null;
}
