import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import type { FinancialView } from "./financial-types";

// The reading as it is shown: ID numbers in the vendor, the document number and the line descriptions are masked (S••••567A).
// Imported readings keep the text as it was read; this is display only. Saving a masked value back never overwrites the stored
// original (see keepStoredWhenMasked).
export function maskFinancialView(view: FinancialView): FinancialView {
  const mask = (text: string | null): string | null => (text === null ? null : maskIdText(text));
  return {
    ...view,
    vendorName: mask(view.vendorName),
    documentNumber: mask(view.documentNumber),
    lines: view.lines.map((line) => ({ ...line, description: maskIdText(line.description) })),
  };
}
