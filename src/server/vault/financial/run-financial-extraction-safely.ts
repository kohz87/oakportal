import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import { REQUEST_FAILED_MESSAGE } from "./financial-constants";
import type { ExtractFinancialResult } from "./extract-financial-document";
import { extractFinancialDocument } from "./extract-financial-document";

// Runs one reading for a fresh upload. A refusal from the reading (no permission, no connector) is reported for that
// document only, so the other files of the batch still go through.
export async function runFinancialExtractionSafely(
  ctx: Ctx,
  input: { documentId: string; model: string | undefined; additionalContext: string | null },
): Promise<ExtractFinancialResult> {
  try {
    return await extractFinancialDocument(ctx, {
      documentId: input.documentId,
      model: input.model ?? null,
      additionalContext: input.additionalContext,
    });
  } catch (err) {
    const message = err instanceof AppError ? err.message : REQUEST_FAILED_MESSAGE;
    return { status: "FAILED", documentId: input.documentId, message };
  }
}
