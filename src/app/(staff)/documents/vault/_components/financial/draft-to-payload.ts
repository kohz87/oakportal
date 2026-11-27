import type { FinancialLineInput, UpdateFinancialInput } from "@/server/vault/financial/financial-types";
import type { FinancialDraft } from "./financial-draft";

import { blankToNullText } from "./blank-to-null-text";

// The payload the save action takes. Lines with nothing typed in them are dropped; the server checks everything else.
export function draftToPayload(documentId: string, draft: FinancialDraft): UpdateFinancialInput {
  const lines: FinancialLineInput[] = draft.lines
    .filter((line) => line.description.trim() !== "" || line.unitPrice.trim() !== "" || line.amount.trim() !== "")
    .map((line) => ({
      ...(line.storedId === undefined ? {} : { id: line.storedId }),
      description: line.description.trim(),
      quantity: line.quantity.trim() === "" ? "1" : line.quantity.trim(),
      unitPrice: line.unitPrice.trim(),
      amount: line.amount.trim(),
    }));
  return {
    documentId,
    kind: draft.kind,
    vendorName: blankToNullText(draft.vendorName),
    documentNumber: blankToNullText(draft.documentNumber),
    documentDate: blankToNullText(draft.documentDate),
    dueDate: blankToNullText(draft.dueDate),
    currency: blankToNullText(draft.currency),
    subtotal: blankToNullText(draft.subtotal),
    tax: blankToNullText(draft.tax),
    total: blankToNullText(draft.total),
    lines,
  };
}
