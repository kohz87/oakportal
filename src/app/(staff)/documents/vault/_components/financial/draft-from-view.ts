import { centsToInputText } from "@/server/vault/financial/cents-to-input-text";
import type { FinancialView } from "@/server/vault/financial/financial-types";
import { newDraftLine } from "./new-draft-line";
import type { FinancialDraft } from "./financial-draft";

// The form's starting copy: the stored reading, or an empty one with a single blank line for a document not yet read.
export function draftFromView(view: FinancialView | null): FinancialDraft {
  if (view === null) {
    return { kind: "INVOICE", vendorName: "", documentNumber: "", documentDate: "", dueDate: "", currency: "SGD", subtotal: "", tax: "", total: "", lines: [] };
  }
  return {
    kind: view.kind,
    vendorName: view.vendorName ?? "",
    documentNumber: view.documentNumber ?? "",
    documentDate: view.documentDate ?? "",
    dueDate: view.dueDate ?? "",
    currency: view.currency ?? "",
    subtotal: centsToInputText(view.subtotalCents),
    tax: centsToInputText(view.taxCents),
    total: centsToInputText(view.totalCents),
    lines: view.lines.map((line) => ({
      ...newDraftLine(),
      storedId: line.id,
      description: line.description,
      quantity: line.quantity,
      unitPrice: centsToInputText(line.unitPriceCents),
      amount: centsToInputText(line.amountCents),
    })),
  };
}
