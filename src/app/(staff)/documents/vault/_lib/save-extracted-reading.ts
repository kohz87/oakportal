import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { updateFinancialExtraction } from "@/server/vault/financial/update-financial-extraction";
import type { ExtractedReadingPlan } from "./plan-extracted-reading";

// Saves the Extracted tab's vendor, document number, date and amount (the amount is the total) as the financial reading,
// from the plan made before the document part was written. The plan's version stamp is the one the form loaded with, so
// a reading changed by someone else in the meantime is refused.
export async function saveExtractedReading(ctx: Ctx, plan: ExtractedReadingPlan): Promise<void> {
  const { documentId, expectedUpdatedAt, vendorName, documentNumber, documentDate, total } = plan;
  const result = await updateFinancialExtraction(ctx, { documentId, expectedUpdatedAt, vendorName, documentNumber, documentDate, total });
  if (result.kind !== "done") throw new ConflictError("The reading was not saved directly. Try again.");
}
