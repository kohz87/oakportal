"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { approveFinancialExtraction } from "@/server/vault/financial/approve-financial-extraction";
import type { FinancialActionResult } from "@/server/vault/financial/financial-types";
import { financialErrorResult } from "../_lib/financial-error-result";
import { financialWriteMessage } from "../_lib/financial-write-message";
import { revalidateVault } from "../_lib/revalidate-vault";

// Approves the financial details of a document. Needs vault approval; an agent's call becomes a proposal instead.
export async function approveFinancialAction(input: { documentId: string; acknowledgeFlags: boolean; expectedUpdatedAt: string }): Promise<FinancialActionResult> {
  try {
    const ctx = await requireCtx();
    const result = await approveFinancialExtraction(ctx, input);
    revalidateVault(null);
    return financialWriteMessage(result, "Approved.");
  } catch (err) {
    return financialErrorResult(err);
  }
}
