"use server";

import { AI_MAKE_DEFAULT_HINT, AI_NEEDS_DEFAULT_TEXT } from "@/lib/ai/ai-needs-default-text";
import { requireCtx } from "@/lib/auth/require-ctx";
import { extractFinancialDocument } from "@/server/vault/financial/extract-financial-document";
import type { FinancialActionResult } from "@/server/vault/financial/financial-types";
import { financialErrorResult } from "../_lib/financial-error-result";
import { revalidateVault } from "../_lib/revalidate-vault";

const NOT_CONFIGURED = "No AI connector is set up. Add one in Setup, or enter the details by hand.";
const NEEDS_DEFAULT = AI_NEEDS_DEFAULT_TEXT + " " + AI_MAKE_DEFAULT_HINT + " Or enter the details by hand.";

// Reads one document as an invoice, receipt or bill with the AI connector. The reading goes to review, never straight to approved.
export async function readFinancialAction(input: { documentId: string; model?: string | null }): Promise<FinancialActionResult> {
  try {
    const ctx = await requireCtx();
    const result = await extractFinancialDocument(ctx, { documentId: input.documentId, model: input.model ?? null });
    if (result.status === "NOT_CONFIGURED") return { ok: false, message: result.needsDefault ? NEEDS_DEFAULT : NOT_CONFIGURED };
    if (result.status === "FAILED") return { ok: false, message: result.message };
    revalidateVault(input.documentId);
    return { ok: true, message: "Read. Check the details below, then approve." };
  } catch (err) {
    return financialErrorResult(err);
  }
}
