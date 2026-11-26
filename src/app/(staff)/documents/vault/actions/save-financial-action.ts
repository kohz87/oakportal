"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { FinancialActionResult, UpdateFinancialInput } from "@/server/vault/financial/financial-types";
import { updateFinancialExtraction } from "@/server/vault/financial/update-financial-extraction";
import { financialErrorResult } from "../_lib/financial-error-result";
import { financialWriteMessage } from "../_lib/financial-write-message";
import { revalidateVault } from "../_lib/revalidate-vault";

// Saves a person's corrections to the financial details of a document. The open document is not re-rendered, so the
// form keeps what was typed; the list is refreshed for its pill.
export async function saveFinancialAction(input: UpdateFinancialInput): Promise<FinancialActionResult> {
  try {
    const ctx = await requireCtx();
    const result = await updateFinancialExtraction(ctx, input);
    revalidateVault(null);
    return financialWriteMessage(result, "Saved.");
  } catch (err) {
    return financialErrorResult(err);
  }
}
