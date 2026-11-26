import type { DocumentCategory, DocumentSubCategory } from "@/generated/prisma/enums";

export type FinancialPanelMode = "none" | "button" | "form";

const FINANCIAL_CATEGORIES: readonly DocumentCategory[] = ["ACCOUNTS_PAYABLE", "ACCOUNTS_RECEIVABLE"];

// What the financial card of a vault document shows. A BizFile and a document in the bin have none. A document with a
// reading, in a payables or receivables category, an expense claim, or opened by hand shows the review form. Any other
// document shows only the "Read as invoice or receipt" button.
export function financialPanelMode(input: {
  category: DocumentCategory | null;
  subCategory: DocumentSubCategory | null;
  hasReading: boolean;
  deleted: boolean;
  byHand: boolean;
}): FinancialPanelMode {
  if (input.deleted || input.subCategory === "BIZFILE") return "none";
  if (input.hasReading || input.byHand || input.subCategory === "EXPENSE_CLAIM") return "form";
  if (input.category !== null && FINANCIAL_CATEGORIES.includes(input.category)) return "form";
  return "button";
}
