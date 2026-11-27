import type { Ctx } from "@/lib/ctx/types";
import { centsToInputText } from "@/server/vault/financial/cents-to-input-text";
import { getFinancialExtraction } from "@/server/vault/financial/get-financial-extraction";
import { updateFinancialExtraction } from "@/server/vault/financial/update-financial-extraction";
import { formValue } from "./form-value";

// Saves the Extracted tab's vendor, document number, date and amount as the financial reading, only when one of them
// changed (so saving the category or company alone never touches an approved reading). The amount is the total.
export async function saveExtractedReading(ctx: Ctx, documentId: string, formData: FormData): Promise<void> {
  const view = await getFinancialExtraction(ctx, { documentId });
  const next = {
    vendorName: formValue(formData, "vendorName"),
    documentNumber: formValue(formData, "documentNumber"),
    documentDate: formValue(formData, "documentDate"),
    total: formValue(formData, "amount"),
  };
  const was = {
    vendorName: view?.vendorName ?? null,
    documentNumber: view?.documentNumber ?? null,
    documentDate: view?.documentDate ?? null,
    total: view?.totalCents ? centsToInputText(view.totalCents) : null,
  };
  const changed =
    next.vendorName !== was.vendorName ||
    next.documentNumber !== was.documentNumber ||
    next.documentDate !== was.documentDate ||
    (next.total ?? "").replace(/,/g, "") !== (was.total ?? "").replace(/,/g, "");
  if (!changed) return;
  await updateFinancialExtraction(ctx, { documentId, ...next, expectedUpdatedAt: view ? view.updatedAt : null });
}
